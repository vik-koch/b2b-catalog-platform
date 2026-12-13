import { Component, inject, input } from '@angular/core';

import {
  InterestReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';

import { listDepth, moreToRead } from './list-depth';
import { periodReport } from './period-report';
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
      @if (interest.report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (interest.shown(); as report) {
        <p
          class="mt-1 text-sm text-ink-subtle transition-opacity"
          [class.opacity-50]="interest.slow()"
          [attr.aria-busy]="interest.report.isLoading()"
        >
          {{ anything(report) ? total(report) : text.none }}
        </p>
      } @else if (interest.slow()) {
        <ui-skeleton class="mt-2 block h-5" />
      }
    </section>

    @if (!interest.report.error() && interest.shown(); as report) {
      @if (anything(report)) {
        <div
          class="mt-6 grid items-start gap-6 transition-opacity md:grid-cols-2"
          [class.opacity-50]="interest.slow()"
          [attr.aria-busy]="interest.report.isLoading()"
        >
          <app-ranked-card
            [heading]="text.products"
            [lines]="lines(report.products, '/product')"
            [empty]="text.noProducts"
            [moreLabel]="moreLabel(report.products)"
            [busy]="interest.report.isLoading()"
            (more)="products.deepen()"
          />
          <app-ranked-card
            [heading]="text.categories"
            [lines]="lines(report.categories, '/catalog')"
            [empty]="text.noCategories"
            [moreLabel]="moreLabel(report.categories)"
            [busy]="interest.report.isLoading()"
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

  protected readonly interest = periodReport(
    () => ({
      ...this.period(),
      products: this.products.depth(),
      categories: this.categories.depth(),
    }),
    (query) => this.statistics.interest(query),
  );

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

  /** Each to its storefront page, which shows an admin an unpublished or
   * deleted product too; a purged one is in no list. */
  protected lines({ ranked }: OpenedList, path: string): RankedLine[] {
    return ranked.map(({ slug, name, count, ordered }) => ({
      label: name,
      link: [path, slug],
      count,
      detail: fillText(this.text.ordered, { count: ordered }),
    }));
  }

  protected moreLabel(list: OpenedList): string | null {
    const count = moreToRead(list);
    return count ? fillText(this.allText.more, { count }) : null;
  }
}
