import { drizzle } from 'drizzle-orm/node-postgres';

import { Database } from '../../platform/db/database';
import {
  DocumentFileMissing,
  DocumentShelf,
  MediaStore,
} from '../../platform/media/media-store';
import { DocumentShelves } from './document-shelves';

/** A real drizzle whose driver answers each query with the next rows. */
function queuedDb(answers: unknown[][][]): Database {
  const client = {
    query: async () => {
      const rows = answers.shift() ?? [];
      return { rows, rowCount: rows.length, fields: [] };
    },
  };
  return drizzle({ client: client as never }) as unknown as Database;
}

/** Records the moves; `missing` names files neither directory holds. */
function fakeStore(missing: string[] = []) {
  const moves: string[] = [];
  const store = {
    shelveDocument: async (filename: string, shelf: DocumentShelf) => {
      if (missing.includes(filename)) throw new DocumentFileMissing(filename);
      moves.push(`${filename} → ${shelf}`);
    },
    unshelveDocument: async (filename: string, shelf: DocumentShelf) => {
      moves.push(`${filename} ✕ ${shelf}`);
    },
  };
  return { store: store as unknown as MediaStore, moves };
}

/**
 * The boot pass (FR-DOC-06): a flag set in the database moves no bytes, so the
 * next start puts each file where its row says.
 */
describe('DocumentShelves.reconcile', () => {
  it('moves a kept file off the public path and an open one back onto it', async () => {
    const db = queuedDb([
      [
        ['/documents/aaaaaaaaaaaa.pdf', true],
        ['/documents/bbbbbbbbbbbb.pdf', false],
      ],
      [], // no open document shares a's bytes
      [], // no kept document shares b's bytes
    ]);
    const { store, moves } = fakeStore();

    await new DocumentShelves(db, store).reconcile();

    expect(moves).toEqual([
      'aaaaaaaaaaaa.pdf → kept',
      'aaaaaaaaaaaa.pdf ✕ open',
      'bbbbbbbbbbbb.pdf → open',
      'bbbbbbbbbbbb.pdf ✕ kept',
    ]);
  });

  it('leaves the public copy where an open document has the same bytes', async () => {
    const db = queuedDb([
      [['/documents/aaaaaaaaaaaa.pdf', true]],
      [['open-twin-id']],
    ]);
    const { store, moves } = fakeStore();

    await new DocumentShelves(db, store).reconcile();

    expect(moves).toEqual(['aaaaaaaaaaaa.pdf → kept']);
  });

  // One lost file must not stop the rest from moving.
  it('goes on past a row whose file no directory holds', async () => {
    const db = queuedDb([
      [
        ['/documents/aaaaaaaaaaaa.pdf', true],
        ['/documents/bbbbbbbbbbbb.pdf', true],
      ],
      [],
    ]);
    const { store, moves } = fakeStore(['aaaaaaaaaaaa.pdf']);

    await new DocumentShelves(db, store).reconcile();

    expect(moves).toEqual([
      'bbbbbbbbbbbb.pdf → kept',
      'bbbbbbbbbbbb.pdf ✕ open',
    ]);
  });
});
