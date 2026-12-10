import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';

import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { visitorFiles } from '../../platform/db/schema';
import { MailAttachment } from '../../platform/mail/mailer';
import { VisitorFileRefused } from '../../platform/visitor-files/visitor-file';
import { VisitorFiles } from '../../platform/visitor-files/visitor-files';
import { users } from './accounts-schema';

/**
 * An account's company document (FR-AUTH-14) after the registration: what the
 * holder and staff open, and the holder replaces or removes. The account row
 * names the file; `VisitorFiles` keeps it.
 */
@Injectable()
export class CompanyDocuments {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly files: VisitorFiles,
  ) {}

  /** Null where the account has none, or no longer exists. */
  async describe(userId: string): Promise<CompanyDocument | null> {
    const [row] = await this.db
      .select({
        fileName: visitorFiles.fileName,
        contentType: visitorFiles.contentType,
        byteSize: visitorFiles.byteSize,
      })
      .from(users)
      .innerJoin(visitorFiles, eq(visitorFiles.id, users.companyDocumentId))
      .where(eq(users.id, userId));
    return row ? (row as CompanyDocument) : null;
  }

  async read(userId: string): Promise<MailAttachment | null> {
    const id = await this.documentId(userId);
    return id ? this.files.read(id) : null;
  }

  /**
   * Claims a staged file for a company's account and removes the one it
   * replaces, after the commit: a failed write keeps the old file.
   */
  async replace(userId: string, token: string): Promise<CompanyDocument> {
    const { claimed, previous } = await this.db.transaction(async (tx) => {
      const [account] = await tx
        .select({
          customerType: users.customerType,
          documentId: users.companyDocumentId,
        })
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      if (account?.customerType !== 'company') {
        throw new ConflictException({
          code: 'not-a-company',
          message: "Only a company's account carries a company document",
        });
      }
      let file;
      try {
        file = await this.files.claim(token, tx);
      } catch (error) {
        if (!(error instanceof VisitorFileRefused)) throw error;
        throw new ConflictException({
          code: error.reason,
          message: 'The file is no longer staged; send it again',
        });
      }
      await tx
        .update(users)
        .set({ companyDocumentId: file.id, updatedAt: new Date() })
        .where(eq(users.id, userId));
      return { claimed: file, previous: account.documentId };
    });
    if (previous) await this.files.remove([previous]);
    const { id: _id, ...document } = claimed;
    return document;
  }

  /** Succeeds where there is none. */
  async remove(userId: string): Promise<void> {
    const id = await this.documentId(userId);
    if (!id) return;
    await this.db
      .update(users)
      .set({ companyDocumentId: null, updatedAt: new Date() })
      .where(eq(users.id, userId));
    await this.files.remove([id]);
  }

  private async documentId(userId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ id: users.companyDocumentId })
      .from(users)
      .where(eq(users.id, userId));
    return row?.id ?? null;
  }
}

/** Inline, for reading; never cached by anybody else, as it is about one
 * company. Shared by the holder's route and staff's. */
export function serveCompanyDocument(
  response: Response,
  document: MailAttachment,
): void {
  response
    .status(200)
    .setHeader('Content-Type', document.contentType)
    .setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
    )
    .setHeader('Cache-Control', 'private, no-store')
    .setHeader('X-Content-Type-Options', 'nosniff')
    .send(document.bytes);
}
