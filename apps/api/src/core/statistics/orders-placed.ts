import { SQL, sql } from 'drizzle-orm';

/** Days of a report, both ends included. */
export interface ReportDays {
  readonly from: string;
  readonly end: string;
}

/**
 * Whether the order aliased `o` was placed on one of the days, as the shop's
 * calendar has them (FR-ADM-24). The statistics read the orders as they
 * stand, whatever became of them, so an order from an external system counts
 * too.
 */
export function placedOn(timeZone: string, { from, end }: ReportDays): SQL {
  return sql`(o."createdAt" AT TIME ZONE ${timeZone})::date BETWEEN ${from}::date AND ${end}::date`;
}
