import { readdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { env } from '../env';
import { LocalMediaStore } from './local-media-store';

const bytes = (s: string): Buffer => Buffer.from(s);

describe('LocalMediaStore', () => {
  const store = new LocalMediaStore();
  const root = env.MEDIA_ROOT as string;

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('stores the bytes under a content-hashed filename', async () => {
    const { url } = await store.put({ bytes: bytes('image'), ext: 'webp' });

    expect(url).toMatch(/^\/media\/[0-9a-f]{12}\.webp$/);
    expect(await readdir(root)).toEqual([url.replace('/media/', '')]);
  });

  it('gives different bytes different URLs', async () => {
    const a = await store.put({ bytes: bytes('one'), ext: 'webp' });
    const b = await store.put({ bytes: bytes('two'), ext: 'webp' });
    expect(a.url).not.toEqual(b.url);
  });

  it('is idempotent: re-storing the same bytes rewrites nothing', async () => {
    const input = { bytes: bytes('dedup'), ext: 'webp' };
    const first = await store.put(input);
    const path = join(root, first.url.replace('/media/', ''));
    const mtimeBefore = (await stat(path)).mtimeMs;

    const second = await store.put(input);

    // Untouched file (same mtime) proves the existing bytes were not rewritten.
    expect((await stat(path)).mtimeMs).toBe(mtimeBefore);
    expect(second.url).toBe(first.url);
    expect(await readdir(root)).toHaveLength(1);
  });

  /** Private files are named at random, not by hash: deleting one order's
   * document must not delete another's. */
  describe('private files', () => {
    it('stores and reads back the exact bytes, under a random key', async () => {
      const { key } = await store.putPrivate({
        bytes: bytes('a payment slip'),
        ext: 'pdf',
      });

      expect(key).toMatch(/^[0-9a-f]{32}\.pdf$/);
      expect(await store.readPrivate(key)).toEqual(bytes('a payment slip'));
      // In a subdirectory of its own, which nothing serves.
      expect(await readdir(join(root, 'private'))).toEqual([key]);
      expect(await readdir(root)).toEqual(['private']);
    });

    it('gives identical bytes two keys', async () => {
      const input = { bytes: bytes('same'), ext: 'pdf' };
      const a = await store.putPrivate(input);
      const b = await store.putPrivate(input);

      expect(a.key).not.toEqual(b.key);
      expect(await readdir(join(root, 'private'))).toHaveLength(2);
    });

    it('deletes, and does not mind deleting twice', async () => {
      const { key } = await store.putPrivate({
        bytes: bytes('gone'),
        ext: 'pdf',
      });

      await store.deletePrivate(key);
      // The row is the record that it existed: a delete that has already
      // happened must not fail the deletion that follows it.
      await expect(store.deletePrivate(key)).resolves.toBeUndefined();
      await expect(store.readPrivate(key)).rejects.toThrow();
    });

    /** Keys are written by the store and never by a client, but a stored value
     * that ever acquired a separator must not read its way out. */
    it('refuses a key that is not one of its own', async () => {
      await expect(store.readPrivate('../deployment.json')).rejects.toThrow();
      await expect(store.deletePrivate('nested/file.pdf')).rejects.toThrow();
    });
  });

  /** A kept document (FR-DOC-06) keeps its hashed name and moves between the
   * public directory and one under private/, which nginx never serves. */
  describe('document shelves', () => {
    const name = (url: string) => url.replace('/documents/', '');

    it('copies an open file to the kept directory, leaving the open one', async () => {
      const { url } = await store.putDocument({
        bytes: bytes('a certificate'),
        ext: 'pdf',
      });

      await store.shelveDocument(name(url), 'kept');

      expect(await readdir(join(root, 'private', 'documents'))).toEqual([
        name(url),
      ]);
      expect(await readdir(join(root, 'documents'))).toEqual([name(url)]);
      expect(await store.readKeptDocument(name(url))).toEqual(
        bytes('a certificate'),
      );
    });

    it('copies a kept file back to the open directory', async () => {
      const { url } = await store.putDocument({
        bytes: bytes('reopened'),
        ext: 'pdf',
      });
      await store.shelveDocument(name(url), 'kept');
      await store.unshelveDocument(name(url), 'open');

      await store.shelveDocument(name(url), 'open');

      expect(await readdir(join(root, 'documents'))).toEqual([name(url)]);
    });

    it('leaves a file already on the shelf untouched', async () => {
      const { url } = await store.putDocument({
        bytes: bytes('twice'),
        ext: 'pdf',
      });
      await store.shelveDocument(name(url), 'kept');
      const path = join(root, 'private', 'documents', name(url));
      const mtimeBefore = (await stat(path)).mtimeMs;

      await store.shelveDocument(name(url), 'kept');

      expect((await stat(path)).mtimeMs).toBe(mtimeBefore);
    });

    it('rejects a file neither directory holds', async () => {
      await expect(
        store.shelveDocument('0123456789ab.pdf', 'kept'),
      ).rejects.toThrow();
    });

    it('does not mind removing a file twice', async () => {
      await expect(
        store.unshelveDocument('0123456789ab.pdf', 'open'),
      ).resolves.toBeUndefined();
    });

    /** The name reaches the store from a request path. */
    it('refuses a name that is not a stored one', async () => {
      await expect(
        store.readKeptDocument('../../deployment.json'),
      ).rejects.toThrow();
      await expect(
        store.shelveDocument('nested/0123456789ab.pdf', 'kept'),
      ).rejects.toThrow();
    });
  });
});
