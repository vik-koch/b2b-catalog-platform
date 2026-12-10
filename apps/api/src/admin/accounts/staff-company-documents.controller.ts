import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';

import {
  CompanyDocuments,
  serveCompanyDocument,
} from '../../core/accounts/company-documents';
import { Auth } from '../../platform/auth/auth.decorator';

/**
 * An account's company document (FR-AUTH-14), for staff judging the
 * registration or serving the customer later. Raw bytes, so no contract.
 */
@Controller('admin/users')
export class StaffCompanyDocumentsController {
  constructor(private readonly documents: CompanyDocuments) {}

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
}
