import { Controller, Headers, Inject, UseGuards } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { eq } from 'drizzle-orm';

import { OpenedPage } from '@b2b-catalog-platform/shared/core/statistics';
import { AuthUser } from '@b2b-catalog-platform/shared/platform';
import { openingContract } from '@b2b-catalog-platform/shared/storefront/statistics';

import { categories, products } from '../../core/catalog/catalog-schema';
import { OPENED_KINDS } from '../../core/statistics/statistics-kinds';
import { CurrentUserOptional } from '../../platform/auth/current-user.decorator';
import { OptionalAuthGuard } from '../../platform/auth/optional-auth.guard';
import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { DailyTally } from '../../platform/tally/daily-tally';
import { BeaconThrottle } from '../../platform/throttling/throttle-presets';
import { countedVisitor } from './counted-visitor';

/**
 * A product or category page opened (FR-ADM-24), counted under the record the
 * slug names now; a slug that names none counts nothing.
 */
@Controller()
export class OpeningController {
  constructor(
    private readonly tally: DailyTally,
    @Inject(DRIZZLE) private readonly db: Database,
  ) {}

  @BeaconThrottle()
  @UseGuards(OptionalAuthGuard)
  @Implement(openingContract.record)
  record(
    @CurrentUserOptional() user: AuthUser | null,
    @Headers('user-agent') userAgent: string | undefined,
  ) {
    return implement(openingContract.record).handler(
      async ({ input: { body } }) => {
        if (countedVisitor(user, userAgent)) {
          const id = await this.idOf(body.page, body.slug);
          if (id) await this.tally.add(OPENED_KINDS[body.page], id);
        }
        return { ok: true as const };
      },
    );
  }

  private async idOf(page: OpenedPage, slug: string): Promise<string | null> {
    const table = page === 'product' ? products : categories;
    const [row] = await this.db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.slug, slug))
      .limit(1);
    return row?.id ?? null;
  }
}
