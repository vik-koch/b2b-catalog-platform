import { Module } from '@nestjs/common';

import { loadShopTimeZone, SHOP_TIME_ZONE } from '../config/deployment-config';
import { DailyTally } from './daily-tally';

@Module({
  providers: [
    DailyTally,
    { provide: SHOP_TIME_ZONE, useFactory: loadShopTimeZone },
  ],
  exports: [DailyTally],
})
export class TallyModule {}
