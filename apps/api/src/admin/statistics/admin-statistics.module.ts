import { Module } from '@nestjs/common';

import {
  loadSearchDays,
  SEARCH_DAYS,
} from '../../core/statistics/statistics-config';
import { SessionModule } from '../../platform/auth/session.module';
import {
  loadShopTimeZone,
  SHOP_TIME_ZONE,
} from '../../platform/config/deployment-config';
import { TallyModule } from '../../platform/tally/tally.module';
import { ArrivalReporter } from './arrival-report';
import { FiguresReporter } from './figures-report';
import { InterestReporter } from './interest-report';
import { SearchesReporter } from './searches-report';
import { AdminStatisticsController } from './statistics.controller';

/** SessionModule supplies the `@Auth` guards. */
@Module({
  imports: [SessionModule, TallyModule],
  controllers: [AdminStatisticsController],
  providers: [
    ArrivalReporter,
    SearchesReporter,
    InterestReporter,
    FiguresReporter,
    { provide: SEARCH_DAYS, useFactory: loadSearchDays },
    { provide: SHOP_TIME_ZONE, useFactory: loadShopTimeZone },
  ],
})
export class AdminStatisticsModule {}
