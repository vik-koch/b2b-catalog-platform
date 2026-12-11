import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';

import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { visitorFiles } from '../../platform/db/schema';
import { MailAttachment } from '../../platform/mail/mailer';
import { VisitorFiles } from '../../platform/visitor-files/visitor-files';
import { users } from './accounts-schema';

/**
 * An account's company document (FR-AUTH-14) after the registration: what the
 * holder and staff open, and staff replace or remove. The account row names
 * the file; `VisitorFiles` keeps it.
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
   * Staff attaching a file that reached the shop otherwise (FR-AUTH-14):
   * rebuilt like any a visitor sends, then put in place of the one before,
   * which goes after the commit so a failed write keeps it. Throws
   * `VisitorFileRefused` for a file the rebuild refuses.
   */
  async replace(
    userId: string,
    file: { bytes: Buffer; name: string },
  ): Promise<CompanyDocument> {
    const staged = await this.files.stage(file.bytes, file.name);
    const previous = await this.db.transaction(async (tx) => {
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
      const claimed = await this.files.claim(staged.token, tx);
      await tx
        .update(users)
        .set({ companyDocumentId: claimed.id, updatedAt: new Date() })
        .where(eq(users.id, userId));
      return account.documentId;
    });
    if (previous) await this.files.remove([previous]);
    const { token: _token, ...document } = staged;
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
