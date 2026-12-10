import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, gt, inArray, isNull, lt } from 'drizzle-orm';

import {
  StagedVisitorFile,
  VisitorFileMime,
} from '@b2b-catalog-platform/shared/platform';

import { Database } from '../db/database';
import { DRIZZLE } from '../db/database.module';
import { visitorFiles } from '../db/schema';
import { MailAttachment } from '../mail/mailer';
import { MEDIA_STORE, MediaStore } from '../media/media-store';
import { rebuildVisitorFile, VisitorFileRefused } from './visitor-file';

/** Long enough for a form left open over lunch; a later claim asks for the
 * file again. */
export const VISITOR_FILE_CLAIM_MS = 24 * 60 * 60 * 1000;

const FILE_NAME_MAX_LENGTH = 255;

type Writer = Pick<Database, 'update'>;

/** One claimed file, as the area that holds it reads it back. */
export interface VisitorFileInfo {
  readonly id: string;
  readonly fileName: string;
  readonly contentType: VisitorFileMime;
  readonly byteSize: number;
}

/**
 * Files visitors send the shop (NFR-SEC-11): rebuilt, kept privately, staged
 * until a form claims one, then the claiming area's to remove.
 */
@Injectable()
export class VisitorFiles {
  private readonly logger = new Logger('VisitorFiles');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(MEDIA_STORE) private readonly store: MediaStore,
  ) {}

  /** Rebuilds and keeps the file, or throws `VisitorFileRefused`. */
  async stage(bytes: Buffer, sentName: string): Promise<StagedVisitorFile> {
    const rebuilt = await rebuildVisitorFile(bytes);
    const { key } = await this.store.putPrivate({
      bytes: rebuilt.bytes,
      ext: rebuilt.ext,
    });
    const token = randomBytes(24).toString('base64url');
    const fileName = visitorFileName(sentName, rebuilt.ext);
    await this.db.insert(visitorFiles).values({
      tokenHash: hashToken(token),
      fileKey: key,
      fileName,
      contentType: rebuilt.mime,
      byteSize: rebuilt.bytes.length,
    });
    return {
      token,
      fileName,
      contentType: rebuilt.mime,
      byteSize: rebuilt.bytes.length,
    };
  }

  /**
   * Takes a staged file for the caller's row, in the caller's transaction
   * where it has one, so a failed order leaves it staged. A token unknown,
   * already claimed or past its time is one refusal: the visitor picks the
   * file again. A claimed file is the caller's to remove: the sweep leaves it.
   */
  async claim(
    token: string,
    tx: Writer = this.db,
    now = new Date(),
  ): Promise<VisitorFileInfo> {
    const [row] = await tx
      .update(visitorFiles)
      .set({ claimedAt: now })
      .where(
        and(
          eq(visitorFiles.tokenHash, hashToken(token)),
          isNull(visitorFiles.claimedAt),
          gt(
            visitorFiles.createdAt,
            new Date(now.getTime() - VISITOR_FILE_CLAIM_MS),
          ),
        ),
      )
      .returning({
        id: visitorFiles.id,
        fileName: visitorFiles.fileName,
        contentType: visitorFiles.contentType,
        byteSize: visitorFiles.byteSize,
      });
    if (!row) throw new VisitorFileRefused('file-expired');
    return { ...row, contentType: row.contentType as VisitorFileMime };
  }

  /** The bytes, for a reader the caller has already found entitled. */
  async read(id: string): Promise<MailAttachment | null> {
    const [row] = await this.db
      .select()
      .from(visitorFiles)
      .where(eq(visitorFiles.id, id))
      .limit(1);
    if (!row) return null;
    return {
      fileName: row.fileName,
      contentType: row.contentType,
      bytes: await this.store.readPrivate(row.fileKey),
    };
  }

  /** Returns how many went. */
  async remove(ids: readonly string[]): Promise<number> {
    if (ids.length === 0) return 0;
    const rows = await this.db
      .delete(visitorFiles)
      .where(inArray(visitorFiles.id, [...ids]))
      .returning({ fileKey: visitorFiles.fileKey });
    await this.deleteFiles(rows);
    return rows.length;
  }

  /** Deletes what no form claimed in time. Returns how many went. */
  async sweepUnclaimed(now = new Date()): Promise<number> {
    const rows = await this.db
      .delete(visitorFiles)
      .where(
        and(
          isNull(visitorFiles.claimedAt),
          lt(
            visitorFiles.createdAt,
            new Date(now.getTime() - VISITOR_FILE_CLAIM_MS),
          ),
        ),
      )
      .returning({ fileKey: visitorFiles.fileKey });
    await this.deleteFiles(rows);
    return rows.length;
  }

  /** After the rows, so an interruption leaves bytes no row names rather
   * than a row naming bytes that are gone. */
  private async deleteFiles(rows: readonly { fileKey: string }[]) {
    await Promise.all(rows.map((row) => this.store.deletePrivate(row.fileKey)));
    if (rows.length > 0)
      this.logger.log(`Deleted ${rows.length} visitor file(s)`);
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * The sent name without its folders or control characters, ending in what
 * the file now is: a JPEG sent as `profile.pdf` would mislead whoever opens
 * the attachment.
 */
export function visitorFileName(sentName: string, ext: string): string {
  const base = (sentName.split(/[/\\]/).pop() ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f"]/g, '')
    .trim();
  const stem = base.replace(/\.[^.]*$/, '').trim() || 'document';
  return `${stem.slice(0, FILE_NAME_MAX_LENGTH - ext.length - 1)}.${ext}`;
}
