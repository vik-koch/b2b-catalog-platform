import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';

import { Auth } from '../../platform/auth/auth.decorator';
import {
  DocumentFileMissing,
  MEDIA_STORE,
  MediaStore,
} from '../../platform/media/media-store';
import { CatalogService } from './catalog.service';

const notFound = () =>
  new NotFoundException({
    code: 'document-not-found',
    message: 'Document not found',
  });

/**
 * The files kept for signed-in visitors (FR-DOC-06): raw bytes, so not an
 * oRPC contract. Any session opens them, staff included, as the admin opens
 * them here too. Open files never come this way: nginx serves those.
 */
@Controller('documents')
export class KeptDocumentsController {
  constructor(
    private readonly catalog: CatalogService,
    @Inject(MEDIA_STORE) private readonly store: MediaStore,
  ) {}

  @Auth()
  @Get(':file')
  async get(
    @Param('file') file: string,
    @Res() response: Response,
  ): Promise<void> {
    const row = await this.catalog.keptDocumentFile(file);
    if (!row) throw notFound();

    let bytes: Buffer;
    try {
      bytes = await this.store.readKeptDocument(file);
    } catch (error) {
      throw error instanceof DocumentFileMissing ? notFound() : error;
    }
    response
      .status(200)
      .setHeader('Content-Type', row.contentType as string)
      .setHeader(
        'Content-Disposition',
        `inline; filename*=UTF-8''${encodeURIComponent(row.fileName as string)}`,
      )
      // Never in a shared cache, and never in a search index, whoever links it.
      .setHeader('Cache-Control', 'private, no-store')
      .setHeader('X-Robots-Tag', 'noindex')
      // The type is the one sniffed at upload; the browser must not guess.
      .setHeader('X-Content-Type-Options', 'nosniff')
      .send(bytes);
  }
}
