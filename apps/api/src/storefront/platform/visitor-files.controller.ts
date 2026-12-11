import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import {
  StagedVisitorFile,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
} from '@b2b-catalog-platform/shared/platform';

import { PublicFormThrottle } from '../../platform/throttling/throttle-presets';
import { VisitorFileRefused } from '../../platform/visitor-files/visitor-file';
import {
  refusal,
  SizeRefusalCode,
} from '../../platform/visitor-files/visitor-file-refusal';
import { VisitorFiles } from '../../platform/visitor-files/visitor-files';

/**
 * Where a visitor's file is staged before the form that carries it is sent
 * (FR-AUTH-14, FR-CART-12). Anyone may post, as a registration has no
 * session; the throttle and the claim deadline bound what that costs.
 */
@Controller('visitor-files')
export class VisitorFilesController {
  constructor(private readonly files: VisitorFiles) {}

  @Post()
  @PublicFormThrottle()
  @UseInterceptors(
    SizeRefusalCode,
    FileInterceptor('file', {
      limits: { fileSize: VISITOR_FILE_MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  async stage(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<StagedVisitorFile> {
    if (!file) {
      throw new BadRequestException('No file uploaded (field "file")');
    }
    try {
      // Multer reads the name as Latin-1; browsers send UTF-8.
      const name = Buffer.from(file.originalname, 'latin1').toString('utf8');
      return await this.files.stage(file.buffer, name);
    } catch (error) {
      if (error instanceof VisitorFileRefused) throw refusal(error.reason);
      throw error;
    }
  }
}
