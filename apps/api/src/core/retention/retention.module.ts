import { Module } from '@nestjs/common';

import { MediaModule } from '../../platform/media/media.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { VisitorFilesModule } from '../../platform/visitor-files/visitor-files.module';
import { OrderDocumentFiles } from '../ordering/order-document-files';
import { SearchCountSweep } from '../statistics/search-count-sweep';
import { loadSearchDays, SEARCH_DAYS } from '../statistics/statistics-config';
import { loadRetention, RETENTION } from './retention-config';
import { RetentionSweep } from './retention-sweep';

@Module({
  // An order's retention also ends its files.
  imports: [MediaModule, VisitorFilesModule, TallyModule],
  providers: [
    RetentionSweep,
    OrderDocumentFiles,
    SearchCountSweep,
    { provide: SEARCH_DAYS, useFactory: loadSearchDays },
    { provide: RETENTION, useFactory: loadRetention },
  ],
  exports: [RetentionSweep],
})
export class RetentionModule {}
