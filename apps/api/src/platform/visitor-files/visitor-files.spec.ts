import { drizzle } from 'drizzle-orm/node-postgres';
import sharp from 'sharp';

import { MediaStore } from '../media/media-store';
import { VisitorFileRefused } from './visitor-file';
import {
  VISITOR_FILE_CLAIM_MS,
  visitorFileName,
  VisitorFiles,
} from './visitor-files';

type Asked = { text: string; values: unknown[] };

/** Through a real drizzle over a client that records each statement and
 * answers it with `rows`. */
function harness(rows: unknown[][] = []) {
  const asked: Asked[] = [];
  const client = {
    query: async (query: string | { text: string }, values: unknown[] = []) => {
      asked.push({
        text: typeof query === 'string' ? query : query.text,
        values,
      });
      return { rows, rowCount: rows.length, fields: [] };
    },
  };
  const stored: Buffer[] = [];
  const deleted: string[] = [];
  const store = {
    putPrivate: async ({ bytes, ext }: { bytes: Buffer; ext: string }) => {
      stored.push(bytes);
      return { key: `${'a'.repeat(32)}.${ext}` };
    },
    deletePrivate: async (key: string) => void deleted.push(key),
  } as unknown as MediaStore;
  const files = new VisitorFiles(drizzle({ client: client as never }), store);
  return { files, asked, stored, deleted };
}

describe('VisitorFiles', () => {
  const now = new Date('2026-12-10T12:00:00Z');

  it('keeps the rebuilt bytes, and only the hash of the token', async () => {
    const { files, asked, stored } = harness();
    const sent = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#123456' },
    })
      .withExif({ IFD0: { Copyright: 'secret' } })
      .jpeg()
      .toBuffer();

    const staged = await files.stage(sent, 'Profil.JPG');

    expect(stored[0]).not.toEqual(sent);
    expect(staged).toMatchObject({
      fileName: 'Profil.jpg',
      contentType: 'image/jpeg',
      byteSize: stored[0].length,
    });
    const insert = asked.find((query) => query.text.startsWith('insert'));
    expect(insert?.values).not.toContain(staged.token);
    expect(insert?.values).toContainEqual(
      expect.stringMatching(/^[0-9a-f]{64}$/),
    );
  });

  it('claims only a file unclaimed and staged within the deadline', async () => {
    const { files, asked } = harness([
      ['id-1', 'a.pdf', 'application/pdf', 10],
    ]);

    const claimed = await files.claim(files['db'], 'token', now);

    expect(claimed).toEqual({
      id: 'id-1',
      fileName: 'a.pdf',
      contentType: 'application/pdf',
      byteSize: 10,
    });
    const [update] = asked;
    expect(update.text).toContain('"claimedAt" is null');
    expect(update.text).toContain('"createdAt" >');
    expect(update.values).toContainEqual(
      new Date(now.getTime() - VISITOR_FILE_CLAIM_MS).toISOString(),
    );
  });

  it('refuses a token it cannot claim as expired', async () => {
    const { files } = harness([]);
    await expect(files.claim(files['db'], 'token', now)).rejects.toEqual(
      new VisitorFileRefused('file-expired'),
    );
  });

  it('deletes the files of what the sweep removed, after the rows', async () => {
    const { files, asked, deleted } = harness([['k1.pdf'], ['k2.png']]);

    expect(await files.sweepUnclaimed(now)).toBe(2);

    expect(asked[0].text).toMatch(/^delete/);
    expect(asked[0].text).toContain('"claimedAt" is null');
    expect(deleted).toEqual(['k1.pdf', 'k2.png']);
  });
});

describe('visitorFileName', () => {
  it.each([
    ['Firmenprofil.pdf', 'pdf', 'Firmenprofil.pdf'],
    ['scan.pdf', 'jpg', 'scan.jpg'],
    ['C:\\Users\\x\\Profil.png', 'png', 'Profil.png'],
    ['../../etc/passwd', 'pdf', 'passwd.pdf'],
    ['a\u0000b"c\r\n.pdf', 'pdf', 'abc.pdf'],
    ['', 'pdf', 'document.pdf'],
    ['.pdf', 'pdf', 'document.pdf'],
  ])('names %j as %s', (sent, ext, expected) => {
    expect(visitorFileName(sent, ext)).toBe(expected);
  });

  it('stays within the column', () => {
    expect(visitorFileName(`${'x'.repeat(400)}.pdf`, 'pdf')).toHaveLength(255);
  });
});
