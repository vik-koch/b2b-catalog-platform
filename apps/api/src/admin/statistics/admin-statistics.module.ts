import { Module } from '@nestjs/common';

import { SessionModule } from '../../platform/auth/session.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalReporter } from './arrival-report';
import { AdminStatisticsController } from './statistics.controller';

/** SessionModule supplies the `@Auth` guards. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [AdminStatisticsController],
  providers: [ArrivalReporter],
})
export class AdminStatisticsModule {}
