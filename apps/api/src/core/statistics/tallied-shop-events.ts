import { Injectable, Logger } from '@nestjs/common';

import { ShopEvent, ShopEvents } from '../../platform/shop-events';
import { DailyTally } from '../../platform/tally/daily-tally';
import { SHOP_EVENT_KINDS } from './statistics-kinds';

/** Counts a registration or an inquiry into the day's total (FR-ADM-24). */
@Injectable()
export class TalliedShopEvents implements ShopEvents {
  private readonly logger = new Logger('ShopEvents');

  constructor(private readonly tally: DailyTally) {}

  async happened(event: ShopEvent): Promise<void> {
    try {
      await this.tally.add(SHOP_EVENT_KINDS[event], '');
    } catch (error) {
      this.logger.warn(`Could not count a ${event}: ${String(error)}`);
    }
  }
}
