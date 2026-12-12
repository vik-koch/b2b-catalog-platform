import { Component, inject, input, resource } from '@angular/core';

import {
  InterestReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';

import { stableValue } from '../../platform/stable-value';
import { listDepth, moreToRead } from './list-depth';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { StatisticsService } from './statistics.service';
import { RankedCard } from './ui/ranked-card';
import { RankedLine } from './ui/ranked-list';

type OpenedList = InterestReport['products'];

/**
 * The products and categories whose pages were opened most over the period,
 * each beside how often it was ordered in it (FR-ADM-24): what draws a look,
 * and what of it is bought.
 */
@Component({
  selector: 'app-interest-cards',
  host: { class: 'block' },
  imports: [Card, Skeleton, ErrorText, RankedCard],
  template: `
    <section uiCard>
      <h2 class="text-base font-medium">{{ text.heading }}</h2>
      @if (report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (shown(); as interest) {
        <p
          class="mt-1 text-sm text-ink-subtle transition-opacity"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          {{ anything(interest) ? total(interest) : text.none }}
        </p>
      } @else if (showSkeleton()) {
        <ui-skeleton class="mt-2 block h-5" />
      }
    </section>

    @if (!report.error() && shown(); as interest) {
      @if (anything(interest)) {
        <div
          class="mt-6 grid items-start gap-6 transition-opacity md:grid-cols-2"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          <app-ranked-card
            [heading]="text.products"
            [lines]="lines(interest.products)"
            [empty]="text.noProducts"
            [moreLabel]="moreLabel(interest.products)"
            [busy]="report.isLoading()"
            (more)="products.deepen()"
          />
          <app-ranked-card
            [heading]="text.categories"
            [lines]="lines(interest.categories)"
            [empty]="text.noCategories"
            [moreLabel]="moreLabel(interest.categories)"
            [busy]="report.isLoading()"
            (more)="categories.deepen()"
          />
        </div>
      }
    }
  `,
})
export class InterestCards {
  readonly period = input.required<StatisticsPeriod>();

  private readonly statistics = inject(StatisticsService);
  private readonly allText = inject(ADMIN_STATISTICS_TEXT);
  protected readonly text = this.allText.interest;
  protected readonly loadError = this.allText.loadError;

  /** How deep each list is read; a new period starts both from the top. */
  protected readonly products = listDepth(this.period);
  protected readonly categories = listDepth(this.period);

  protected readonly report = resource({
    params: () => ({
      ...this.period(),
      products: this.products.depth(),
      categories: this.categories.depth(),
    }),
    loader: ({ params }) => this.statistics.interest(params),
  });

  /** Held while the next period loads, so the cards keep their height. */
  protected readonly shown = stableValue(this.report);
  protected readonly showSkeleton = delayedLoading(this.report.isLoading);
  protected readonly dimmed = delayedLoading(this.report.isLoading);

  /** Whether a list has a line: openings of a page since purged count in
   * the totals but in no list. */
  protected anything({ products, categories }: InterestReport): boolean {
    return products.ranked.length + categories.ranked.length > 0;
  }

  protected total(interest: InterestReport): string {
    return fillText(this.text.total, {
      products: interest.productOpenings,
      categories: interest.categoryOpenings,
    });
  }

  protected lines({ ranked }: OpenedList): RankedLine[] {
    return ranked.map(({ name, count, ordered }) => ({
      label: name,
      count,
      detail: fillText(this.text.ordered, { count: ordered }),
    }));
  }

  protected moreLabel(list: OpenedList): string | null {
    const count = moreToRead(list);
    return count ? fillText(this.allText.more, { count }) : null;
  }
}
