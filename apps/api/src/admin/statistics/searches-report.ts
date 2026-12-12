import { Inject, Injectable } from '@nestjs/common';

import {
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { SEARCHES_LISTED } from '@b2b-catalog-platform/shared/core/statistics';

import { SEARCH_DAYS } from '../../core/statistics/statistics-config';
import {
  EMPTY_SEARCH_KIND,
  SEARCH_KIND,
} from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { DailyTally, TallyTotal } from '../../platform/tally/daily-tally';

/** The most frequent queries over a period, and apart from them those that
 * found nothing (FR-ADM-24). */
@Injectable()
export class SearchesReporter {
  constructor(
    private readonly tally: DailyTally,
    @Inject(SEARCH_DAYS) private readonly searchDays: number,
  ) {}

  async report({ from, to }: StatisticsPeriod): Promise<SearchesReport> {
    // The same days the arrivals read, so both answer for one period.
    const { starts, end } = periodSeries(from, to);
    const [queries, empty] = await Promise.all([
      this.tally.totals(SEARCH_KIND, starts[0], end),
      this.tally.totals(EMPTY_SEARCH_KIND, starts[0], end),
    ]);
    return {
      keptDays: this.searchDays,
      queries: ranked(queries),
      empty: ranked(empty),
    };
  }
}

/** The most first; a tie by the query, so a reload keeps the order. */
function ranked(totals: readonly TallyTotal[]) {
  return totals
    .map(({ key, count }) => ({ query: key, count }))
    .sort((a, b) => b.count - a.count || a.query.localeCompare(b.query))
    .slice(0, SEARCHES_LISTED);
}
