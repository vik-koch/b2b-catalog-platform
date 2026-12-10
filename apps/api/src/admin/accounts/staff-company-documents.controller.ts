import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';

import { StaffUsersService } from '../../core/accounts/staff-users.service';
import { Auth } from '../../platform/auth/auth.decorator';

/**
 * An account's company document (FR-AUTH-14), for staff judging the
 * registration or serving the customer later. Raw bytes, so no contract.
 */
@Controller('admin/users')
export class StaffCompanyDocumentsController {
  constructor(private readonly users: StaffUsersService) {}

  @Auth('admin', 'manager')
  @Get(':id/company-document')
  async get(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() response: Response,
  ): Promise<void> {
    const document = await this.users.companyDocument(id);
    if (!document) {
      throw new NotFoundException({
        code: 'document-not-found',
        message: 'This account has no company document',
      });
    }
    response
      .status(200)
      .setHeader('Content-Type', document.contentType)
      .setHeader(
        'Content-Disposition',
        `inline; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
      )
      // A file about one company is never cached by anybody else.
      .setHeader('Cache-Control', 'private, no-store')
      .setHeader('X-Content-Type-Options', 'nosniff')
      .send(document.bytes);
  }
}
