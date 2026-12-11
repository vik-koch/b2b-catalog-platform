import {
  BadRequestException,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';
import {
  AuthUser,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
} from '@b2b-catalog-platform/shared/platform';

import {
  CompanyDocuments,
  serveCompanyDocument,
} from '../../core/accounts/company-documents';
import { StaffUsersService } from '../../core/accounts/staff-users.service';
import { AuditLogger } from '../../platform/audit/audit.logger';
import { Auth } from '../../platform/auth/auth.decorator';
import { CurrentUser } from '../../platform/auth/current-user.decorator';
import { VisitorFileRefused } from '../../platform/visitor-files/visitor-file';
import {
  refusal,
  SizeRefusalCode,
} from '../../platform/visitor-files/visitor-file-refusal';

const accountNotFound = () =>
  new NotFoundException({
    code: 'account-not-found',
    message: 'No such account',
  });

/**
 * An account's company document (FR-AUTH-14), for staff judging the
 * registration or serving the customer later: opened, and replaced or removed
 * on the customer's word, as the holder cannot. Raw bytes, so no contract.
 * Open while an external system owns customers: it neither sends nor sets
 * the document.
 */
@Controller('admin/users')
export class StaffCompanyDocumentsController {
  constructor(
    private readonly documents: CompanyDocuments,
    private readonly users: StaffUsersService,
    private readonly audit: AuditLogger,
  ) {}

  @Auth('admin', 'manager')
  @Get(':id/company-document')
  async get(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() response: Response,
  ): Promise<void> {
    // An unknown account and one without a document answer alike.
    const document = await this.documents.read(id);
    if (!document) {
      throw new NotFoundException({
        code: 'document-not-found',
        message: 'This account has no company document',
      });
    }
    serveCompanyDocument(response, document);
  }

  /** In place of any it had; rebuilt like a visitor's file (NFR-SEC-11). */
  @Auth('admin', 'manager')
  @Put(':id/company-document')
  @UseInterceptors(
    SizeRefusalCode,
    FileInterceptor('file', {
      limits: { fileSize: VISITOR_FILE_MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  async replace(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<CompanyDocument> {
    if (!file) {
      throw new BadRequestException('No file uploaded (field "file")');
    }
    const user = await this.users.findById(id);
    if (!user) throw accountNotFound();
    // Before the rebuild, so a refused account costs no work.
    if (user.customerType !== 'company') {
      throw new ConflictException({
        code: 'not-a-company',
        message: "Only a company's account carries a company document",
      });
    }
    try {
      const document = await this.documents.replace(id, {
        bytes: file.buffer,
        // Multer reads the name as Latin-1; browsers send UTF-8.
        name: Buffer.from(file.originalname, 'latin1').toString('utf8'),
      });
      this.audit.record('user.companyDocumentReplaced', actor, {
        id,
        name: user.email,
      });
      return document;
    } catch (error) {
      if (error instanceof VisitorFileRefused) throw refusal(error.reason);
      throw error;
    }
  }

  /** Succeeds where there is none. */
  @Auth('admin', 'manager')
  @Delete(':id/company-document')
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const user = await this.users.findById(id);
    if (!user) throw accountNotFound();
    await this.documents.remove(id);
    this.audit.record('user.companyDocumentRemoved', actor, {
      id,
      name: user.email,
    });
  }
}
