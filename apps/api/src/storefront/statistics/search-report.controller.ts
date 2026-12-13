import { Controller, Headers, UseGuards } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { AuthUser } from '@b2b-catalog-platform/shared/platform';
import { searchReportContract } from '@b2b-catalog-platform/shared/storefront/statistics';

import { parseSearchQuery } from '../../core/catalog/product-search';
import { SEARCH_KINDS } from '../../core/statistics/statistics-kinds';
import { CurrentUserOptional } from '../../platform/auth/current-user.decorator';
import { OptionalAuthGuard } from '../../platform/auth/optional-auth.guard';
import { DailyTally } from '../../platform/tally/daily-tally';
import { BeaconThrottle } from '../../platform/throttling/throttle-presets';
import { countedVisitor } from './counted-visitor';

/**
 * A search a visitor ran (FR-ADM-24), counted under the query as the search
 * ran it, so case, spacing and punctuation make no second entry; a query too
 * short to run is no search. One that found nothing is counted again among
 * the empty ones, and one that ended on a suggestion among the suggested
 * ones.
 */
@Controller()
export class SearchReportController {
  constructor(private readonly tally: DailyTally) {}

  @BeaconThrottle()
  @UseGuards(OptionalAuthGuard)
  @Implement(searchReportContract.record)
  record(
    @CurrentUserOptional() user: AuthUser | null,
    @Headers('user-agent') userAgent: string | undefined,
  ) {
    return implement(searchReportContract.record).handler(
      async ({ input: { body } }) => {
        const query = parseSearchQuery(body.query)?.normalized;
        if (query && countedVisitor(user, userAgent)) {
          await this.tally.add(SEARCH_KINDS.all, query);
          if (body.results === 0) {
            await this.tally.add(SEARCH_KINDS.empty, query);
          }
          if (body.via === 'suggestions') {
            await this.tally.add(SEARCH_KINDS.suggested, query);
          }
        }
        return { ok: true as const };
      },
    );
  }
}
