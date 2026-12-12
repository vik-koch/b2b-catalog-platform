import { Controller, UseGuards } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { AuthUser } from '@b2b-catalog-platform/shared/platform';
import { arrivalContract } from '@b2b-catalog-platform/shared/storefront/statistics';

import {
  ARRIVAL_KIND,
  arrivalKey,
} from '../../core/statistics/statistics-kinds';
import { CurrentUserOptional } from '../../platform/auth/current-user.decorator';
import { OptionalAuthGuard } from '../../platform/auth/optional-auth.guard';
import { DailyTally } from '../../platform/tally/daily-tally';
import { BeaconThrottle } from '../../platform/throttling/throttle-presets';
import { arrivalSource } from './arrival-channel';

/**
 * A visit that began (FR-ADM-24), counted into the day's total for its
 * channel and source. Staff are read off the session and left out; the
 * answer is the same, so a page cannot tell.
 */
@Controller()
export class ArrivalController {
  constructor(private readonly tally: DailyTally) {}

  @BeaconThrottle()
  @UseGuards(OptionalAuthGuard)
  @Implement(arrivalContract.record)
  record(@CurrentUserOptional() user: AuthUser | null) {
    return implement(arrivalContract.record).handler(
      async ({ input: { body } }) => {
        if (user?.role !== 'admin' && user?.role !== 'manager') {
          await this.tally.add(ARRIVAL_KIND, arrivalKey(arrivalSource(body)));
        }
        return { ok: true as const };
      },
    );
  }
}
