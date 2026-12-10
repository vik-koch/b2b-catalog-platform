import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import axios from 'axios';
import { PDFDocument, PDFName, PDFString } from 'pdf-lib';
import { Client } from 'pg';

import { mediaPath, requireEnv } from '../support/env';

/** A visitor's file (NFR-SEC-11): staged without a session, kept only as the
 * copy the platform rebuilt, refused with a code the form can word. */

function form(bytes: Buffer, name: string, type: string): FormData {
  const data = new FormData();
  data.append('file', new Blob([new Uint8Array(bytes)], { type }), name);
  return data;
}

const upload = (data: FormData) =>
  axios.post('/visitor-files', data, { validateStatus: () => true });

/** A page that runs a script on opening. */
async function scriptedPdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.catalog.set(
    PDFName.of('OpenAction'),
    doc.context.obj({ S: 'JavaScript', JS: PDFString.of('app.alert(1)') }),
  );
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

describe('Visitor files (NFR-SEC-11)', () => {
  let client: Client;
  const tokens: string[] = [];
  const hash = (token: string) =>
    createHash('sha256').update(token).digest('hex');

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
  });

  afterAll(async () => {
    await client.query(
      'delete from visitor_files where "tokenHash" = any($1)',
      [tokens.map(hash)],
    );
    await client.end();
  });

  it('stages a PDF without a session and keeps only the rebuilt copy', async () => {
    const sent = await scriptedPdf();
    const res = await upload(form(sent, 'Firmenprofil.pdf', 'application/pdf'));

    expect(res.status).toBe(201);
    expect(res.data).toMatchObject({
      fileName: 'Firmenprofil.pdf',
      contentType: 'application/pdf',
    });
    tokens.push(res.data.token);

    const { rows } = await client.query(
      'select "fileKey", "byteSize", "claimedAt" from visitor_files where "tokenHash" = $1',
      [hash(res.data.token)],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].claimedAt).toBeNull();
    const kept = await readFile(mediaPath('private', rows[0].fileKey));
    expect(kept.length).toBe(rows[0].byteSize);
    expect(kept.toString('latin1')).toContain('%PDF-');
    expect(kept.toString('latin1')).not.toContain('/JavaScript');
  });

  it('names the file by what it became, not what it was called', async () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const res = await upload(form(png, 'profile.pdf', 'application/pdf'));

    expect(res.status).toBe(201);
    expect(res.data).toMatchObject({
      fileName: 'profile.png',
      contentType: 'image/png',
    });
    tokens.push(res.data.token);
  });

  it.each([
    ['a text file', Buffer.from('just text'), 415, 'file-type-not-accepted'],
    ['a broken PDF', Buffer.from('%PDF-1.7\nnothing'), 422, 'file-unreadable'],
  ])('refuses %s with its code', async (_, bytes, status, code) => {
    const res = await upload(form(bytes, 'x.pdf', 'application/pdf'));
    expect(res.status).toBe(status);
    expect(res.data.code).toBe(code);
  });

  it('refuses a file over the cap with its code', async () => {
    const res = await upload(
      form(Buffer.alloc(10 * 1024 * 1024 + 1), 'big.pdf', 'application/pdf'),
    );
    expect(res.status).toBe(413);
    expect(res.data.code).toBe('file-too-large');
  });

  it('asks for a file', async () => {
    const res = await axios.post('/visitor-files', new FormData(), {
      validateStatus: () => true,
    });
    expect(res.status).toBe(400);
  });
});
