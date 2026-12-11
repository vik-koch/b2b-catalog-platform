import { Module } from '@nestjs/common';

import { MediaModule } from '../../platform/media/media.module';
import { VisitorFilesModule } from '../../platform/visitor-files/visitor-files.module';
import { OrderDocumentFiles } from './order-document-files';
import { OrderErasure } from './order-erasure';

/** Ordering's step in an account's erasure. */
@Module({
  // The document store the supplied files are removed from.
  imports: [MediaModule, VisitorFilesModule],
  providers: [OrderErasure, OrderDocumentFiles],
  exports: [OrderErasure],
})
export class OrderErasureModule {}
