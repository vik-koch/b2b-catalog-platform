import { Module } from '@nestjs/common';

import {
  loadSearchDays,
  SEARCH_DAYS,
} from '../../core/statistics/statistics-config';
import { SessionModule } from '../../platform/auth/session.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalReporter } from './arrival-report';
import { SearchesReporter } from './searches-report';
import { AdminStatisticsController } from './statistics.controller';

/** SessionModule supplies the `@Auth` guards. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [AdminStatisticsController],
  providers: [
    ArrivalReporter,
    SearchesReporter,
    { provide: SEARCH_DAYS, useFactory: loadSearchDays },
  ],
})
export class AdminStatisticsModule {}
