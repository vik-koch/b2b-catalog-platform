import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import type { Response } from 'express';

import type { AuthUser } from '@b2b-catalog-platform/shared/platform';

import {
  CompanyDocuments,
  serveCompanyDocument,
} from '../../core/accounts/company-documents';
import { Auth } from '../../platform/auth/auth.decorator';
import { CurrentUser } from '../../platform/auth/current-user.decorator';

/** The holder opening their company's document (FR-AUTH-14). Raw bytes, so
 * no contract; replacing and removing it are `AccountController`'s. */
@Auth()
@Controller('account')
export class AccountCompanyDocumentController {
  constructor(private readonly documents: CompanyDocuments) {}

  @Get('company-document')
  async get(
    @CurrentUser() actor: AuthUser,
    @Res() response: Response,
  ): Promise<void> {
    const document = await this.documents.read(actor.id);
    if (!document) {
      throw new NotFoundException({
        code: 'document-not-found',
        message: 'This account has no company document',
      });
    }
    serveCompanyDocument(response, document);
  }
}
