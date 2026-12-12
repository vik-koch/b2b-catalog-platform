import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

import {
  FiguresReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';

import { placedOn } from '../../core/statistics/orders-placed';
import { SHOP_EVENT_KINDS } from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { SHOP_TIME_ZONE } from '../../platform/config/deployment-config';
import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { DailyTally, TallyDays } from '../../platform/tally/daily-tally';

/**
 * The shop's own figures over a period (FR-ADM-24): the orders placed, read
 * from the orders, and the registrations and inquiries counted as they
 * arrived, with the first day anything was counted.
 */
@Injectable()
export class FiguresReporter {
  constructor(
    private readonly tally: DailyTally,
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SHOP_TIME_ZONE) private readonly timeZone: string,
  ) {}

  async report({ from, to }: StatisticsPeriod): Promise<FiguresReport> {
    const { days } = periodSeries(from, to);
    const [orders, registrations, inquiries, countedSince] = await Promise.all([
      this.orders(days),
      this.tally.summary(SHOP_EVENT_KINDS.registration, days),
      this.tally.summary(SHOP_EVENT_KINDS.inquiry, days),
      this.tally.firstDay(),
    ]);
    return {
      orders,
      registrations: registrations.count,
      inquiries: inquiries.count,
      countedSince,
    };
  }

  private async orders(days: TallyDays): Promise<number> {
    const { rows } = await this.db.execute<{ placed: number }>(sql`
      SELECT count(*)::int AS placed FROM orders o
      WHERE ${placedOn(this.timeZone, days)}`);
    return rows[0]?.placed ?? 0;
  }
}
