import { access } from 'node:fs/promises';
import { hash } from '@node-rs/argon2';
import axios from 'axios';
import { PDFDocument } from 'pdf-lib';
import { Client } from 'pg';

import { consentVersion } from '../support/consent';
import { mediaPath, requireEnv } from '../support/env';
import {
  deleteMatching,
  messageBody,
  messagesMatching,
} from '../support/mailpit';

const SUFFIX = Math.random().toString(36).slice(2, 10);
const REGISTRANT = `e2e-company-doc-${SUFFIX}@example.com`;
const MANAGER = `e2e-company-doc-manager-${SUFFIX}@example.com`;
const PASSWORD = 'e2e-company-doc-password';

const STAFF_MAIL = `to:"${requireEnv('MAIL_STAFF_TO')}" subject:"New registration" "${REGISTRANT}"`;
const REGISTRANT_MAIL = `to:"${REGISTRANT}"`;

async function stage(): Promise<string> {
  const doc = await PDFDocument.create();
  doc.addPage();
  const data = new FormData();
  data.append(
    'file',
    new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' }),
    'Firmenprofil.pdf',
  );
  const res = await axios.post('/visitor-files', data);
  return res.data.token;
}

const register = async (companyDocument: string) =>
  axios.post(
    '/auth/register',
    {
      consentVersion: await consentVersion('account'),
      email: REGISTRANT,
      firstName: 'Jane',
      lastName: 'Doe',
      phone: '+494012345678',
      customerType: 'company',
      companyName: 'Kontor GmbH',
      // The demo deployment's format: DE + nine digits.
      companyRegistrationId: 'DE123456789',
      companyDocument,
    },
    { validateStatus: () => true },
  );

/** FR-AUTH-14 end to end: kept with the registration, mailed to staff only,
 * opened by staff, gone with a declined registration. */
describe('A company document with a registration (FR-AUTH-14)', () => {
  let client: Client;
  let managerCookie: string;

  const registrant = async () => {
    const { rows } = await client.query(
      `select u.id, f.id as "fileId", f."fileKey"
         from users u left join visitor_files f on f.id = u."companyDocumentId"
        where u.email = $1`,
      [REGISTRANT],
    );
    return rows[0];
  };
  const asStaff = (
    method: 'get' | 'delete',
    url: string,
    cookie = managerCookie,
  ) =>
    axios.request({
      method,
      url,
      headers: cookie ? { Cookie: cookie } : {},
      responseType: 'arraybuffer',
      validateStatus: () => true,
    });

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
    await client.query('delete from users where email = any($1)', [
      [REGISTRANT, MANAGER],
    ]);
    await client.query(
      `insert into users (email, "passwordHash", role, status, "passwordSetAt")
       values ($1, $2, 'manager', 'active', now())`,
      [MANAGER, await hash(PASSWORD)],
    );
    const login = await axios.post('/auth/login', {
      email: MANAGER,
      password: PASSWORD,
    });
    const session = (login.headers['set-cookie'] as string[] | undefined)?.find(
      (c) => c.startsWith('session='),
    );
    if (!session) throw new Error(`could not sign in as ${MANAGER}`);
    managerCookie = session.split(';')[0];
    await deleteMatching(STAFF_MAIL);
    await deleteMatching(REGISTRANT_MAIL);
  });

  afterAll(async () => {
    await client.query('delete from users where email = any($1)', [
      [REGISTRANT, MANAGER],
    ]);
    await client.query('delete from consents where email = $1', [REGISTRANT]);
    await deleteMatching(STAFF_MAIL);
    await deleteMatching(REGISTRANT_MAIL);
    await client.end();
  });

  it('keeps the file with the registration and attaches it to the staff mail only', async () => {
    const token = await stage();
    expect((await register(token)).status).toBe(200);

    expect((await registrant()).fileId).toBeTruthy();
    const [staff] = await messagesMatching(STAFF_MAIL);
    expect((await messageBody(staff.ID)).Attachments).toEqual([
      expect.objectContaining({ FileName: 'Firmenprofil.pdf' }),
    ]);
    const [confirmation] = await messagesMatching(REGISTRANT_MAIL);
    expect((await messageBody(confirmation.ID)).Attachments).toEqual([]);
  });

  it('refuses the same token twice, as no longer staged', async () => {
    const token = await stage();
    await client.query('delete from users where email = $1', [REGISTRANT]);
    expect((await register(token)).status).toBe(200);
    await client.query('delete from users where email = $1', [REGISTRANT]);

    const again = await register(token);
    expect(again.status).toBe(409);
    expect(again.data.code).toBe('file-expired');
  });

  it('shows it to staff on the account, and opens it', async () => {
    await client.query('delete from users where email = $1', [REGISTRANT]);
    await register(await stage());
    const { id } = await registrant();

    const account = await axios.get(`/admin/users/${id}`, {
      headers: { Cookie: managerCookie },
    });
    expect(account.data.companyDocument).toMatchObject({
      fileName: 'Firmenprofil.pdf',
      contentType: 'application/pdf',
    });

    const file = await asStaff('get', `/admin/users/${id}/company-document`);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('application/pdf');
    expect(file.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.from(file.data).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('keeps it from anyone but staff', async () => {
    const { id } = await registrant();
    expect(
      (await asStaff('get', `/admin/users/${id}/company-document`, '')).status,
    ).toBe(401);
  });

  it('removes the file when the registration is declined', async () => {
    const { id, fileId, fileKey } = await registrant();

    expect((await asStaff('delete', `/admin/users/${id}`)).status).toBe(200);

    const { rows } = await client.query(
      'select 1 from visitor_files where id = $1',
      [fileId],
    );
    expect(rows).toHaveLength(0);
    await expect(access(mediaPath('private', fileKey))).rejects.toThrow();
  });
});

/** FR-AUTH-14 after approval: the holder opens it, changes it only through
 * the shop, and it goes with the account. */
describe('A company document on the account (FR-AUTH-14)', () => {
  const HOLDER = `e2e-company-doc-holder-${SUFFIX}@example.com`;
  const PERSON = `e2e-company-doc-person-${SUFFIX}@example.com`;
  let client: Client;
  let holderCookie: string;
  let personCookie: string;
  /** By id: deleting the account rewrites its address. */
  const ids: string[] = [];

  const signIn = async (email: string) => {
    const res = await axios.post('/auth/login', { email, password: PASSWORD });
    const session = (res.headers['set-cookie'] as string[] | undefined)?.find(
      (c) => c.startsWith('session='),
    );
    if (!session) throw new Error(`could not sign in as ${email}`);
    return session.split(';')[0];
  };
  const as = (cookie: string) => ({
    headers: { Cookie: cookie },
    validateStatus: () => true,
  });
  const fileOf = async (email: string) => {
    const { rows } = await client.query(
      `select f.id, f."fileKey" from users u
         join visitor_files f on f.id = u."companyDocumentId"
        where u.email = $1`,
      [email],
    );
    return rows[0] as { id: string; fileKey: string } | undefined;
  };
  const gone = async (file: { id: string; fileKey: string }) => {
    const { rows } = await client.query(
      'select 1 from visitor_files where id = $1',
      [file.id],
    );
    expect(rows).toHaveLength(0);
    await expect(access(mediaPath('private', file.fileKey))).rejects.toThrow();
  };

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
    await client.query('delete from users where email = any($1)', [
      [HOLDER, PERSON],
    ]);
    const passwordHash = await hash(PASSWORD);
    for (const [email, type] of [
      [HOLDER, 'company'],
      [PERSON, 'person'],
    ]) {
      const { rows } = await client.query(
        `insert into users (email, "passwordHash", role, status, "passwordSetAt",
                            "firstName", "lastName", phone, "customerType",
                            "companyName", "companyRegistrationId")
         values ($1, $2, 'user', 'active', now(), 'Jane', 'Doe', '+494012345678',
                 $3, $4, $5)
         returning id`,
        [
          email,
          passwordHash,
          type,
          type === 'company' ? 'Kontor GmbH' : null,
          type === 'company' ? 'DE123456789' : null,
        ],
      );
      ids.push(rows[0].id);
    }
    holderCookie = await signIn(HOLDER);
    personCookie = await signIn(PERSON);
  });

  afterAll(async () => {
    await client.query('delete from users where id = any($1)', [ids]);
    await client.end();
  });

  /** As a registration leaves it: a staged file, claimed for the account. */
  const attach = async (email: string) => {
    const token = await stage();
    await client.query(
      `with claimed as (
         update visitor_files set "claimedAt" = now()
          where "tokenHash" = encode(sha256($1::bytea), 'hex')
          returning id)
       update users set "companyDocumentId" = (select id from claimed)
        where email = $2`,
      [token, email],
    );
  };

  it('shows it on the profile and opens it for the holder', async () => {
    await attach(HOLDER);

    const profile = await axios.get('/account/profile', as(holderCookie));
    expect(profile.data.companyDocument).toMatchObject({
      fileName: 'Firmenprofil.pdf',
      contentType: 'application/pdf',
    });

    const file = await axios.get('/account/company-document', {
      ...as(holderCookie),
      responseType: 'arraybuffer',
    });
    expect(file.status).toBe(200);
    expect(file.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.from(file.data).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('answers 404 to an account without one', async () => {
    expect(
      (await axios.get('/account/company-document', as(personCookie))).status,
    ).toBe(404);
  });

  it('offers the holder no way to change it', async () => {
    for (const method of ['put', 'delete'] as const) {
      const res = await axios.request({
        method,
        url: '/account/company-document',
        data: { token: 'x' },
        ...as(holderCookie),
      });
      expect(res.status).toBe(404);
    }
  });

  it('goes with the account when the holder deletes it', async () => {
    const before = await fileOf(HOLDER);
    if (!before) throw new Error('no document before deletion');

    const res = await axios.post(
      '/account/delete',
      { password: PASSWORD },
      as(holderCookie),
    );

    expect(res.status).toBe(200);
    await gone(before);
  });
});

/** FR-AUTH-14 for staff: a newer document arrives by mail, and staff put it
 * in place of the old one, or take it off, on the customer's word. */
describe('Staff keeping the company document (FR-AUTH-14)', () => {
  const STAFF = `e2e-company-doc-staff-${SUFFIX}@example.com`;
  const COMPANY = `e2e-company-doc-firm-${SUFFIX}@example.com`;
  const PERSON = `e2e-company-doc-private-${SUFFIX}@example.com`;
  let client: Client;
  let staffCookie: string;
  let customerCookie: string;
  const ids: Record<string, string> = {};

  const pdfForm = async (name = 'Neu.pdf') => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const data = new FormData();
    data.append(
      'file',
      new Blob([new Uint8Array(await doc.save())], {
        type: 'application/pdf',
      }),
      name,
    );
    return data;
  };
  const send = (
    method: 'put' | 'delete',
    email: string,
    cookie = staffCookie,
    data?: FormData,
  ) =>
    axios.request({
      method,
      url: `/admin/users/${ids[email]}/company-document`,
      data,
      headers: cookie ? { Cookie: cookie } : {},
      validateStatus: () => true,
    });
  const fileOf = async (email: string) => {
    const { rows } = await client.query(
      `select f.id, f."fileKey", f."fileName" from users u
         join visitor_files f on f.id = u."companyDocumentId"
        where u.email = $1`,
      [email],
    );
    return rows[0] as
      { id: string; fileKey: string; fileName: string } | undefined;
  };
  const signIn = async (email: string) => {
    const res = await axios.post('/auth/login', { email, password: PASSWORD });
    const session = (res.headers['set-cookie'] as string[] | undefined)?.find(
      (c) => c.startsWith('session='),
    );
    if (!session) throw new Error(`could not sign in as ${email}`);
    return session.split(';')[0];
  };

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
    await client.query('delete from users where email = any($1)', [
      [STAFF, COMPANY, PERSON],
    ]);
    const passwordHash = await hash(PASSWORD);
    for (const [email, role, type] of [
      [STAFF, 'manager', null],
      [COMPANY, 'user', 'company'],
      [PERSON, 'user', 'person'],
    ] as const) {
      const { rows } = await client.query(
        `insert into users (email, "passwordHash", role, status, "passwordSetAt",
                            "customerType", "companyName", "companyRegistrationId")
         values ($1, $2, $3, 'active', now(), $4, $5, $6)
         returning id`,
        [
          email,
          passwordHash,
          role,
          type,
          type === 'company' ? 'Kontor GmbH' : null,
          type === 'company' ? 'DE123456789' : null,
        ],
      );
      ids[email] = rows[0].id;
    }
    staffCookie = await signIn(STAFF);
    customerCookie = await signIn(COMPANY);
  });

  afterAll(async () => {
    await client.query('delete from users where id = any($1)', [
      Object.values(ids),
    ]);
    await client.end();
  });

  it('attaches a file to an account that had none', async () => {
    const res = await send('put', COMPANY, staffCookie, await pdfForm());

    expect(res.status).toBe(200);
    expect(res.data).toMatchObject({
      fileName: 'Neu.pdf',
      contentType: 'application/pdf',
    });
    expect((await fileOf(COMPANY))?.fileName).toBe('Neu.pdf');
  });

  it('replaces it, deleting the file it replaced', async () => {
    const before = await fileOf(COMPANY);
    if (!before) throw new Error('no document to replace');

    const res = await send(
      'put',
      COMPANY,
      staffCookie,
      await pdfForm('Neuer.pdf'),
    );

    expect(res.status).toBe(200);
    expect((await fileOf(COMPANY))?.fileName).toBe('Neuer.pdf');
    const { rows } = await client.query(
      'select 1 from visitor_files where id = $1',
      [before.id],
    );
    expect(rows).toHaveLength(0);
    await expect(
      access(mediaPath('private', before.fileKey)),
    ).rejects.toThrow();
  });

  it('refuses a file the rebuild refuses, with its code', async () => {
    const data = new FormData();
    data.append('file', new Blob(['just text']), 'x.pdf');
    const res = await send('put', COMPANY, staffCookie, data);
    expect(res.status).toBe(415);
    expect(res.data.code).toBe('file-type-not-accepted');
  });

  it('refuses one for a private person', async () => {
    const res = await send('put', PERSON, staffCookie, await pdfForm());
    expect(res.status).toBe(409);
    expect(res.data.code).toBe('not-a-company');
  });

  it('keeps the routes from the customer themselves', async () => {
    expect(
      (await send('put', COMPANY, customerCookie, await pdfForm())).status,
    ).toBe(403);
    expect((await send('delete', COMPANY, customerCookie)).status).toBe(403);
  });

  it('removes it, and answers alike when there is none', async () => {
    const before = await fileOf(COMPANY);
    if (!before) throw new Error('no document to remove');

    expect((await send('delete', COMPANY)).status).toBe(200);
    expect(await fileOf(COMPANY)).toBeUndefined();
    await expect(
      access(mediaPath('private', before.fileKey)),
    ).rejects.toThrow();
    expect((await send('delete', COMPANY)).status).toBe(200);
  });
});
