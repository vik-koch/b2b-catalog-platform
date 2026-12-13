import { Controller, Headers, UseGuards } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { AuthUser } from '@b2b-catalog-platform/shared/platform';
import { arrivalContract } from '@b2b-catalog-platform/shared/storefront/statistics';

import {
  ARRIVAL_CAMPAIGN_KIND,
  ARRIVAL_KIND,
  arrivalCampaignKey,
  arrivalKey,
} from '../../core/statistics/statistics-kinds';
import { CurrentUserOptional } from '../../platform/auth/current-user.decorator';
import { OptionalAuthGuard } from '../../platform/auth/optional-auth.guard';
import { DailyTally } from '../../platform/tally/daily-tally';
import { BeaconThrottle } from '../../platform/throttling/throttle-presets';
import { arrivalSource, campaignOf } from './arrival-channel';
import { countedVisitor } from './counted-visitor';

/** A visit that began (FR-ADM-24), counted into the day's total for its
 * channel and source, and for its campaign where the link names one. */
@Controller()
export class ArrivalController {
  constructor(private readonly tally: DailyTally) {}

  @BeaconThrottle()
  @UseGuards(OptionalAuthGuard)
  @Implement(arrivalContract.record)
  record(
    @CurrentUserOptional() user: AuthUser | null,
    @Headers('user-agent') userAgent: string | undefined,
  ) {
    return implement(arrivalContract.record).handler(
      async ({ input: { body } }) => {
        if (countedVisitor(user, userAgent)) {
          const source = arrivalSource(body);
          await this.tally.add(ARRIVAL_KIND, arrivalKey(source));
          const campaign = campaignOf(body);
          if (campaign) {
            await this.tally.add(
              ARRIVAL_CAMPAIGN_KIND,
              arrivalCampaignKey({ ...source, campaign }),
            );
          }
        }
        return { ok: true as const };
      },
    );
  }
}
