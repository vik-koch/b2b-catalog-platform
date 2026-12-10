import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { and, eq, isNotNull } from 'drizzle-orm';

import { DOCUMENT_URL_PREFIX } from '@b2b-catalog-platform/shared/platform';

import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import {
  DocumentFileMissing,
  DocumentShelf,
  MEDIA_STORE,
  MediaStore,
} from '../../platform/media/media-store';
import { documents } from './catalog-schema';

/** The stored name a file's URL carries, or null for one no upload gave. */
export function storedDocumentFilename(url: string): string | null {
  const prefix = `${DOCUMENT_URL_PREFIX}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

const shelfOf = (kept: boolean): DocumentShelf => (kept ? 'kept' : 'open');

/**
 * Keeps a document's bytes in the directory its `fileKept` says (FR-DOC-06,
 * ADR 0075). A save places them before its row says so and tidies after; the
 * boot pass does both for every row, so a flag changed in the database, a
 * restore or a save that failed halfway comes right on the next start.
 */
@Injectable()
export class DocumentShelves implements OnApplicationBootstrap {
  private readonly logger = new Logger('DocumentShelves');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(MEDIA_STORE) private readonly store: MediaStore,
  ) {}

  /** Off the request path: a boot does not wait on the volume. */
  onApplicationBootstrap(): void {
    void this.reconcile().catch((error) =>
      this.logger.error('Could not put the document files in place', error),
    );
  }

  /**
   * Puts the file where `kept` says, copying it from the other directory.
   * Rejects with `DocumentFileMissing` for a URL no upload gave or bytes
   * neither directory holds.
   */
  async place(fileUrl: string, kept: boolean): Promise<void> {
    const filename = storedDocumentFilename(fileUrl);
    if (!filename) throw new DocumentFileMissing(fileUrl);
    await this.store.shelveDocument(filename, shelfOf(kept));
  }

  /**
   * Takes the copy on the other side away once no document of that kind names
   * it, so a newly kept file stops answering at its public address at once.
   * Identical bytes on an open document stay public, as that document shows
   * them. A failure leaves a copy behind, which the next boot tidies.
   */
  async tidy(fileUrl: string, kept: boolean): Promise<void> {
    const filename = storedDocumentFilename(fileUrl);
    if (!filename) return;
    const [shared] = await this.db
      .select({ id: documents.id })
      .from(documents)
      .where(and(eq(documents.fileUrl, fileUrl), eq(documents.fileKept, !kept)))
      .limit(1);
    if (shared) return;
    try {
      await this.store.unshelveDocument(filename, shelfOf(!kept));
    } catch (error) {
      this.logger.warn(`Could not remove the other copy of ${filename}`, error);
    }
  }

  /** Every document with a file, placed and tidied. A few dozen rows. */
  async reconcile(): Promise<void> {
    const rows = await this.db
      .select({ fileUrl: documents.fileUrl, fileKept: documents.fileKept })
      .from(documents)
      .where(isNotNull(documents.fileUrl));
    for (const { fileUrl, fileKept } of rows) {
      const url = fileUrl as string;
      try {
        await this.place(url, fileKept);
      } catch (error) {
        if (!(error instanceof DocumentFileMissing)) throw error;
        // Nothing to move: the row names bytes no directory holds.
        this.logger.warn(`No stored file for ${url}`);
        continue;
      }
      await this.tidy(url, fileKept);
    }
  }
}
