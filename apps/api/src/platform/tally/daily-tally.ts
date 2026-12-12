import { Inject, Injectable } from '@nestjs/common';
import { and, asc, between, desc, eq, inArray, lt, sql } from 'drizzle-orm';

import { shopToday } from '@b2b-catalog-platform/shared/platform';

import { SHOP_TIME_ZONE } from '../config/deployment-config';
import { Database } from '../db/database';
import { DRIZZLE } from '../db/database.module';
import { dailyCounts } from '../db/schema';

/** One kind's total for a key over a run of days. */
export interface TallyTotal {
  readonly key: string;
  readonly count: number;
}

/** One kind over a run of days: how many keys it counted, and its total. */
export interface TallySummary {
  readonly keys: number;
  readonly count: number;
}

/** One kind's total for a day or a week, named by its first day. */
export interface TallyStep {
  readonly start: string;
  readonly count: number;
}

/**
 * Counts per shop day (FR-ADM-24): one more for a kind and key today, and the
 * totals back over a period. Knows no kind; the counting area names them.
 */
@Injectable()
export class DailyTally {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SHOP_TIME_ZONE) private readonly timeZone: string,
  ) {}

  /** The shop's day, as the counts are kept by it. */
  today(now: Date = new Date()): string {
    return shopToday(this.timeZone, now);
  }

  async add(kind: string, key: string, now: Date = new Date()): Promise<void> {
    await this.db
      .insert(dailyCounts)
      .values({ day: this.today(now), kind, key, count: 1 })
      .onConflictDoUpdate({
        target: [dailyCounts.kind, dailyCounts.day, dailyCounts.key],
        set: { count: sql`${dailyCounts.count} + 1` },
      });
  }

  /** Per key over the days from `from` to `to`, both included. */
  async totals(kind: string, from: string, to: string): Promise<TallyTotal[]> {
    const total = sql<number>`sum(${dailyCounts.count})::int`;
    return this.db
      .select({ key: dailyCounts.key, count: total })
      .from(dailyCounts)
      .where(
        and(eq(dailyCounts.kind, kind), between(dailyCounts.day, from, to)),
      )
      .groupBy(dailyCounts.key);
  }

  /** The `limit` keys counted most over the same days, the most first; a
   * tie by the key, so a deeper read repeats the order of a shallower one. */
  async top(
    kind: string,
    from: string,
    to: string,
    limit: number,
  ): Promise<TallyTotal[]> {
    const total = sql<number>`sum(${dailyCounts.count})::int`;
    return this.db
      .select({ key: dailyCounts.key, count: total })
      .from(dailyCounts)
      .where(
        and(eq(dailyCounts.kind, kind), between(dailyCounts.day, from, to)),
      )
      .groupBy(dailyCounts.key)
      .orderBy(desc(total), asc(dailyCounts.key))
      .limit(limit);
  }

  /** How many keys over the same days, and their sum. */
  async summary(kind: string, from: string, to: string): Promise<TallySummary> {
    const [row] = await this.db
      .select({
        keys: sql<number>`count(distinct ${dailyCounts.key})::int`,
        count: sql<number>`coalesce(sum(${dailyCounts.count}), 0)::int`,
      })
      .from(dailyCounts)
      .where(
        and(eq(dailyCounts.kind, kind), between(dailyCounts.day, from, to)),
      );
    return row;
  }

  /** Per day or per week (Monday first) over the same days; one with
   * nothing counted is absent. */
  async series(
    kind: string,
    from: string,
    to: string,
    unit: 'day' | 'week',
  ): Promise<TallyStep[]> {
    // Written in, not bound: a parameter in the select and another in the
    // GROUP BY are two expressions to Postgres, and the query is refused.
    const field = sql.raw(unit === 'week' ? `'week'` : `'day'`);
    const start = sql<string>`to_char(date_trunc(${field}, ${dailyCounts.day}), 'YYYY-MM-DD')`;
    return this.db
      .select({ start, count: sql<number>`sum(${dailyCounts.count})::int` })
      .from(dailyCounts)
      .where(
        and(eq(dailyCounts.kind, kind), between(dailyCounts.day, from, to)),
      )
      .groupBy(start);
  }

  /** The first day anything was counted, of any kind; null before then. */
  async firstDay(): Promise<string | null> {
    const [row] = await this.db
      .select({
        day: sql<string | null>`to_char(min(${dailyCounts.day}), 'YYYY-MM-DD')`,
      })
      .from(dailyCounts);
    return row?.day ?? null;
  }

  /** Deletes the kinds' counts of the days before `day`; returns how many. */
  async removeBefore(kinds: readonly string[], day: string): Promise<number> {
    const removed = await this.db
      .delete(dailyCounts)
      .where(
        and(inArray(dailyCounts.kind, [...kinds]), lt(dailyCounts.day, day)),
      );
    return removed.rowCount ?? 0;
  }
}
