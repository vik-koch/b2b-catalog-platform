import { access } from 'node:fs/promises';
import { hash } from '@node-rs/argon2';
import axios from 'axios';
import { PDFDocument } from 'pdf-lib';
import { Client } from 'pg';

import { priceProduct } from '../support/catalog-fixture';
import { mediaPath, requireEnv } from '../support/env';
import {
  deleteMatching,
  messageBody,
  messagesMatching,
} from '../support/mailpit';

/**
 * The invoiced company's own document with an order (FR-CART-12): staged,
 * claimed with the order, mailed to staff only, read by whoever may read the
 * order, and gone with its personal details.
 */

const R = Date.now().toString(36);
const ADMIN_EMAIL = `e2e-order-doc-admin-${R}@example.com`;
const OTHER_EMAIL = `e2e-order-doc-other-${R}@example.com`;
const CONTACT_EMAIL = `e2e-order-doc-contact-${R}@example.com`;
const PASSWORD = 'e2e-order-doc-password';
const SOURCE_PREFIX = `E2E-ORDER-DOC-${R}`;
const PRODUCT = `${SOURCE_PREFIX}-a`;
const SLUG = `e2e-order-doc-a-${R}`;
const PIECE_MINOR = 250;
const PIECES = 10;
const STAFF_INBOX = requireEnv('MAIL_STAFF_TO');

function sessionCookie(setCookie: string[] | undefined): string {
  const cookie = setCookie
    ?.find((c) => c.startsWith('session='))
    ?.split(';')[0];
  if (!cookie) throw new Error('expected a session cookie');
  return cookie;
}

async function stage(): Promise<string> {
  const doc = await PDFDocument.create();
  doc.addPage();
  const data = new FormData();
  data.append(
    'file',
    new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' }),
    'Firmenprofil.pdf',
  );
  return (await axios.post('/visitor-files', data)).data.token;
}

describe('A company document with an order (FR-CART-12)', () => {
  let client: Client;
  let adminCookie: string;
  let otherCookie: string;

  const address = {
    label: null,
    street: 'Hafenstraße 12',
    street2: null,
    postalCode: '20359',
    city: 'Hamburg',
    region: null,
    country: 'DE',
  };

  const place = (
    companyDocument: string | undefined,
    party: { name: string; registrationId: string | null } = {
      name: 'Nordwerk AG',
      registrationId: 'DE987654321',
    },
  ) =>
    axios.post(
      '/orders',
      {
        lines: [{ slug: SLUG, unit: 'pack', pieces: PIECES }],
        contact: {
          name: 'Ada Lovelace',
          email: CONTACT_EMAIL,
          phone: '+49 40 7654321',
        },
        fulfilmentMethod: 'delivery',
        party,
        deliveryAddress: address,
        pickupLocationKey: null,
        billingAddress: address,
        paymentMethod: party.registrationId ? 'bank-transfer' : 'cash',
        preferredDate: null,
        customerNote: null,
        expectedTotalMinor: PIECE_MINOR * PIECES,
        companyDocument,
      },
      { validateStatus: () => true },
    );

  const fileOf = async (reference: string) => {
    const { rows } = await client.query(
      `select f.id, f."fileKey" from orders o
         join visitor_files f on f.id = o."companyDocumentId"
        where o.reference = $1`,
      [reference],
    );
    return rows[0] as { id: string; fileKey: string } | undefined;
  };
  const read = (path: string, cookie?: string) =>
    axios.get(path, {
      headers: cookie ? { Cookie: cookie } : {},
      responseType: 'arraybuffer',
      validateStatus: () => true,
    });

  let reference: string;
  let publicToken: string;

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();

    const { rows: categories } = await client.query(
      `INSERT INTO categories ("sourceId", slug, name)
       VALUES ($1, $1, $1) RETURNING id`,
      [SOURCE_PREFIX.toLowerCase()],
    );
    await client.query(
      `INSERT INTO products (
         "sourceId", slug, name, "piecesPerPack", "packsPerBox", "minPieceQty",
         "boxVolume", "boxWeight", "boxCount", "categoryId", "publishedAt")
       VALUES ($1, $2, $3, 10, 4, 10, '0.240', '12.500', 1, $4, now())`,
      [PRODUCT, SLUG, `E2E ${SLUG}`, categories[0].id],
    );
    await priceProduct(client, PRODUCT, PIECE_MINOR);

    const passwordHash = await hash(PASSWORD);
    await client.query(
      `INSERT INTO users (email, "passwordHash", role, status)
       VALUES ($1, $2, 'admin', 'active'), ($3, $2, 'user', 'active')`,
      [ADMIN_EMAIL, passwordHash, OTHER_EMAIL],
    );
    const signIn = async (email: string) =>
      sessionCookie(
        (await axios.post('/auth/login', { email, password: PASSWORD }))
          .headers['set-cookie'],
      );
    adminCookie = await signIn(ADMIN_EMAIL);
    otherCookie = await signIn(OTHER_EMAIL);
  });

  afterAll(async () => {
    await deleteMatching(`to:${CONTACT_EMAIL}`);
    if (reference) await deleteMatching(`to:"${STAFF_INBOX}" "${reference}"`);
    const { rows } = await client.query(
      `SELECT DISTINCT r."orderId" AS id FROM order_items i
         JOIN order_revisions r ON r.id = i."revisionId"
        WHERE i."productSourceId" LIKE $1`,
      [`${SOURCE_PREFIX}%`],
    );
    const ids = rows.map((row: { id: string }) => row.id);
    await client.query(
      'DELETE FROM destruction_records WHERE "subjectId" = ANY($1)',
      [ids],
    );
    await client.query('DELETE FROM orders WHERE id = ANY($1)', [ids]);
    await client.query('DELETE FROM products WHERE "sourceId" LIKE $1', [
      `${SOURCE_PREFIX}%`,
    ]);
    await client.query('DELETE FROM categories WHERE "sourceId" = $1', [
      SOURCE_PREFIX.toLowerCase(),
    ]);
    await client.query('DELETE FROM users WHERE email = ANY($1)', [
      [ADMIN_EMAIL, OTHER_EMAIL],
    ]);
    await client.end();
  });

  it('keeps the file with the order and attaches it to the staff mail only', async () => {
    const res = await place(await stage());
    expect(res.status).toBe(201);
    reference = res.data.reference;
    publicToken = res.data.publicToken;

    expect(await fileOf(reference)).toBeDefined();

    const [staff] = await messagesMatching(
      `to:"${STAFF_INBOX}" "${reference}"`,
    );
    expect((await messageBody(staff.ID)).Attachments).toContainEqual(
      expect.objectContaining({ FileName: 'Firmenprofil.pdf' }),
    );
    const [receipt] = await messagesMatching(
      `to:${CONTACT_EMAIL} "${reference}"`,
    );
    expect(
      (await messageBody(receipt.ID)).Attachments.map((a) => a.FileName),
    ).not.toContain('Firmenprofil.pdf');
  });

  it('shows it on the order, and opens it for staff and for the mailed link', async () => {
    const detail = await axios.get(`/admin/orders/${reference}`, {
      headers: { Cookie: adminCookie },
    });
    expect(detail.data.companyDocument).toMatchObject({
      fileName: 'Firmenprofil.pdf',
      contentType: 'application/pdf',
    });

    const staff = await read(
      `/order-documents/${reference}/company-document`,
      adminCookie,
    );
    expect(staff.status).toBe(200);
    expect(staff.headers['cache-control']).toBe('private, no-store');

    const link = await read(
      `/order-documents/by-token/${publicToken}/company-document`,
    );
    expect(link.status).toBe(200);
    expect(Buffer.from(link.data).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('keeps it from a customer whose order it is not', async () => {
    const res = await read(
      `/order-documents/${reference}/company-document`,
      otherCookie,
    );
    expect(res.status).toBe(404);
  });

  it('refuses a token already claimed', async () => {
    const token = await stage();
    expect((await place(token)).status).toBe(201);

    const again = await place(token);
    expect(again.status).toBe(409);
    expect(again.data.code).toBe('file-expired');
  });

  it('refuses one for an order invoiced to a person', async () => {
    const res = await place(await stage(), {
      name: 'Ada Lovelace',
      registrationId: null,
    });
    expect(res.status).toBe(400);
  });

  it('goes with the order’s personal details', async () => {
    const file = await fileOf(reference);
    if (!file) throw new Error('no document on the order');
    await client.query(
      `UPDATE orders SET status = 'completed' WHERE reference = $1`,
      [reference],
    );

    const res = await axios.delete(`/admin/orders/${reference}/personal-data`, {
      headers: { Cookie: adminCookie },
      validateStatus: () => true,
    });

    expect(res.status).toBeLessThan(300);
    expect(await fileOf(reference)).toBeUndefined();
    const { rows } = await client.query(
      'select 1 from visitor_files where id = $1',
      [file.id],
    );
    expect(rows).toHaveLength(0);
    await expect(access(mediaPath('private', file.fileKey))).rejects.toThrow();
  });
});
