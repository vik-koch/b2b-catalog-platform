import {
  STATISTICS_MAX_DAYS,
  STATISTICS_MAX_WEEKS,
  StatisticsUnit,
} from '@b2b-catalog-platform/shared/core/statistics';

import { TallyDays } from '../../platform/tally/daily-tally';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The bars a picked period is drawn in, each named by its first day, and
 * the days they cover, which every report of the period reads. */
export interface PeriodSeries {
  readonly unit: StatisticsUnit;
  readonly starts: readonly string[];
  readonly days: TallyDays;
}

/**
 * A period of up to `STATISTICS_MAX_DAYS` days is read day by day as picked.
 * A longer one in whole weeks: `from` moves back to its Monday, `to` on to its
 * Sunday, and the latest weeks are kept when it runs past the limit.
 */
export function periodSeries(from: string, to: string): PeriodSeries {
  const first = at(from);
  const last = at(to);
  if ((last - first) / DAY_MS < STATISTICS_MAX_DAYS) {
    const starts: string[] = [];
    for (let day = first; day <= last; day += DAY_MS) starts.push(isoDay(day));
    return { unit: 'day', starts, days: { from, end: to } };
  }
  const starts: string[] = [];
  for (let week = monday(last); week >= monday(first); week -= 7 * DAY_MS) {
    starts.unshift(isoDay(week));
    if (starts.length === STATISTICS_MAX_WEEKS) break;
  }
  return {
    unit: 'week',
    starts,
    days: { from: starts[0], end: isoDay(monday(last) + 6 * DAY_MS) },
  };
}

function at(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

function monday(day: number): number {
  return day - ((new Date(day).getUTCDay() + 6) % 7) * DAY_MS;
}

function isoDay(day: number): string {
  return new Date(day).toISOString().slice(0, 10);
}
