import { Inject, Injectable } from '@nestjs/common';

import { addIsoDays } from '@b2b-catalog-platform/shared/platform';

import { DailyTally } from '../../platform/tally/daily-tally';
import { SEARCH_DAYS } from './statistics-config';
import { SEARCH_KINDS } from './statistics-kinds';

/** Ends search counts past the deployment's period (FR-ADM-24); the
 * retention sweep runs it with the others. */
@Injectable()
export class SearchCountSweep {
  constructor(
    private readonly tally: DailyTally,
    @Inject(SEARCH_DAYS) private readonly searchDays: number,
  ) {}

  /** Keeps today and the days before it, `searchDays` in all. Returns how
   * many counts it deleted. */
  sweep(now = new Date()): Promise<number> {
    const firstKept = addIsoDays(this.tally.today(now), 1 - this.searchDays);
    return this.tally.removeBefore(Object.values(SEARCH_KINDS), firstKept);
  }
}
