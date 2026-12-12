import { Module } from '@nestjs/common';

import { SessionModule } from '../../platform/auth/session.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalController } from './arrival.controller';
import { OpeningController } from './opening.controller';
import { SearchReportController } from './search-report.controller';

/** SessionModule supplies the guard that tells staff apart. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [ArrivalController, OpeningController, SearchReportController],
})
export class StorefrontStatisticsModule {}
