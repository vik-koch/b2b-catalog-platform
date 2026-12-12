import { hash } from '@node-rs/argon2';
import axios from 'axios';
import { Client } from 'pg';

import { priceProduct } from '../support/catalog-fixture';
import { requireEnv } from '../support/env';

const R = Date.now().toString(36);
const ADMIN_EMAIL = `e2e-interest-admin-${R}@example.com`;
const PASSWORD = 'e2e-interest-password';
const PREFIX = `e2e-interest-${R}`;
const PARENT = `${PREFIX}-coffee`;
const CHILD = `${PREFIX}-beans`;
const ORDERED = `${PREFIX}-hafen`;
const BROWSED = `${PREFIX}-dolce`;
const PIECE_MINOR = 250;
const PIECES = 10;

/** A day either side of today, so the shop's zone cannot put today outside. */
function aroundToday(): { from: string; to: string } {
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  return { from: day(-1), to: day(1) };
}

const address = {
  label: null,
  street: 'Hafenstraße 12',
  street2: null,
  postalCode: '20359',
  city: 'Hamburg',
  region: null,
  country: 'DE',
};

describe('product interest (FR-ADM-24)', () => {
  let client: Client;
  let adminCookie: string;

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
    await client.query(
      `DELETE FROM daily_counts WHERE kind IN ('product-opened', 'category-opened')`,
    );

    const { rows: parents } = await client.query(
      `INSERT INTO categories ("sourceId", slug, name)
       VALUES ($1, $1, 'E2E Coffee') RETURNING id`,
      [PARENT],
    );
    const { rows: children } = await client.query(
      `INSERT INTO categories ("sourceId", slug, name, "parentId")
       VALUES ($1, $1, 'E2E Beans', $2) RETURNING id`,
      [CHILD, parents[0].id],
    );
    for (const [slug, name] of [
      [ORDERED, 'E2E Hafen'],
      [BROWSED, 'E2E Dolce'],
    ]) {
      await client.query(
        `INSERT INTO products (
           "sourceId", slug, name, "piecesPerPack", "packsPerBox",
           "minPieceQty", "categoryId", "publishedAt")
         VALUES ($1, $1, $2, 10, 4, 10, $3, now())`,
        [slug, name, children[0].id],
      );
      await priceProduct(client, slug, PIECE_MINOR);
    }

    await client.query(
      `INSERT INTO users (email, "passwordHash", role, status)
       VALUES ($1, $2, 'admin', 'active')`,
      [ADMIN_EMAIL, await hash(PASSWORD)],
    );
    const login = await axios.post('/auth/login', {
      email: ADMIN_EMAIL,
      password: PASSWORD,
    });
    const session = (login.headers['set-cookie'] as string[] | undefined)?.find(
      (c) => c.startsWith('session='),
    );
    if (!session) throw new Error('login did not return a session cookie');
    adminCookie = session.split(';')[0];

    // A guest's order, so the session above stays out of it.
    const placed = await axios.post(
      '/orders',
      {
        lines: [{ slug: ORDERED, unit: 'pack', pieces: PIECES }],
        contact: {
          name: 'Ada Lovelace',
          email: `contact-${R}@example.com`,
          phone: '+49 40 7654321',
        },
        fulfilmentMethod: 'delivery',
        party: { name: 'Kontor GmbH', registrationId: 'DE123456789' },
        deliveryAddress: address,
        pickupLocationKey: null,
        billingAddress: address,
        paymentMethod: 'bank-transfer',
        preferredDate: null,
        customerNote: null,
        expectedTotalMinor: PIECE_MINOR * PIECES,
      },
      { validateStatus: () => true },
    );
    expect(placed.status).toBe(201);
  });

  afterAll(async () => {
    await client.query(
      `DELETE FROM daily_counts WHERE kind IN ('product-opened', 'category-opened')`,
    );
    await client.query(
      `DELETE FROM orders WHERE id IN (
         SELECT r."orderId" FROM order_items i
           JOIN order_revisions r ON r.id = i."revisionId"
          WHERE i."productSourceId" = $1)`,
      [ORDERED],
    );
    await client.query('DELETE FROM products WHERE "sourceId" = ANY($1)', [
      [ORDERED, BROWSED],
    ]);
    await client.query('DELETE FROM categories WHERE "sourceId" = $1', [CHILD]);
    await client.query('DELETE FROM categories WHERE "sourceId" = $1', [
      PARENT,
    ]);
    await client.query('DELETE FROM users WHERE email = $1', [ADMIN_EMAIL]);
    await client.end();
  });

  it('counts openings by record and reports them beside the orders', async () => {
    const open = (page: string, slug: string, cookie?: string) =>
      axios.post(
        '/statistics/opening',
        { page, slug },
        { headers: cookie ? { Cookie: cookie } : {} },
      );
    await open('product', ORDERED);
    await open('product', ORDERED);
    await open('product', BROWSED);
    await open('product', `${PREFIX}-gone`);
    await open('product', BROWSED, adminCookie);
    await open('category', CHILD);
    await open('category', PARENT);

    const res = await axios.get('/admin/statistics/interest', {
      params: { ...aroundToday(), products: 1 },
      headers: { Cookie: adminCookie },
    });

    // The parent holds the ordered product a level down; of the two opened
    // once, the tie goes to the slug first in order.
    expect(res.data).toEqual({
      productOpenings: 3,
      categoryOpenings: 2,
      products: {
        ranked: [{ slug: ORDERED, name: 'E2E Hafen', count: 2, ordered: 1 }],
        distinct: 2,
      },
      categories: {
        ranked: [
          { slug: CHILD, name: 'E2E Beans', count: 1, ordered: 1 },
          { slug: PARENT, name: 'E2E Coffee', count: 1, ordered: 1 },
        ],
        distinct: 2,
      },
    });
  });
});
