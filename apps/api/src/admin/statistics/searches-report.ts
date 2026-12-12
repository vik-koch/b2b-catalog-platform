import { Inject, Injectable } from '@nestjs/common';

import {
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';

import { SEARCH_DAYS } from '../../core/statistics/statistics-config';
import { SEARCH_KINDS } from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { DailyTally } from '../../platform/tally/daily-tally';

/** A period, and how deep each list is read. */
export interface SearchesRead extends StatisticsPeriod {
  readonly queries: number;
  readonly empty: number;
}

/** The most frequent queries over a period, and apart from them those that
 * found nothing (FR-ADM-24), each read as deep as asked. */
@Injectable()
export class SearchesReporter {
  constructor(
    private readonly tally: DailyTally,
    @Inject(SEARCH_DAYS) private readonly searchDays: number,
  ) {}

  async report(read: SearchesRead): Promise<SearchesReport> {
    const { days } = periodSeries(read.from, read.to);
    const [queries, all, empty, allEmpty, suggested] = await Promise.all([
      this.tally.top(SEARCH_KINDS.all, days, read.queries),
      this.tally.summary(SEARCH_KINDS.all, days),
      this.tally.top(SEARCH_KINDS.empty, days, read.empty),
      this.tally.summary(SEARCH_KINDS.empty, days),
      this.tally.summary(SEARCH_KINDS.suggested, days),
    ]);
    const ranked = (totals: typeof queries) =>
      totals.map(({ key, count }) => ({ query: key, count }));
    return {
      keptDays: this.searchDays,
      searches: all.count,
      suggested: suggested.count,
      queries: { ranked: ranked(queries), distinct: all.keys },
      empty: { ranked: ranked(empty), distinct: allEmpty.keys },
    };
  }
}
