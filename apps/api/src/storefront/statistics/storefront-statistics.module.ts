import { Module } from '@nestjs/common';

import { SessionModule } from '../../platform/auth/session.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalController } from './arrival.controller';
import { SearchReportController } from './search-report.controller';

/** SessionModule supplies the guard that tells staff apart. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [ArrivalController, SearchReportController],
})
export class StorefrontStatisticsModule {}
