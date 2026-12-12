import { Module } from '@nestjs/common';

import { SessionModule } from '../../platform/auth/session.module';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalController } from './arrival.controller';

/** SessionModule supplies the guard that tells staff apart. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [ArrivalController],
})
export class StorefrontStatisticsModule {}
