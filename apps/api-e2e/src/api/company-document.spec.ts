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
