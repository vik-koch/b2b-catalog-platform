import { Component, computed, inject, input } from '@angular/core';

import {
  SearchesReport,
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

const DAY_MS = 86_400_000;

type RankedReport = SearchesReport['queries'];

/**
 * What visitors searched for over the period, and apart from it what found
 * nothing (FR-ADM-24), which is what the catalog or its wording is missing.
 * Each list is read deeper on asking, afresh from the top, so a query that
 * climbed between two reads is neither shown twice nor skipped.
 */
@Component({
  selector: 'app-searches-cards',
  host: { class: 'block' },
  imports: [Card, Skeleton, ErrorText, RankedCard],
  template: `
    <!-- The summary on its own card, each list on another: the two lists
         answer different questions and are read apart. -->
    <section uiCard>
      <h2 class="text-base font-medium">{{ text.heading }}</h2>
      @if (searches.report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (searches.shown(); as report) {
        <div
          class="transition-opacity"
          [class.opacity-50]="searches.slow()"
          [attr.aria-busy]="searches.report.isLoading()"
        >
          <p class="mt-1 text-sm text-ink-subtle">
            {{ report.searches ? split(report) : text.none }}
          </p>
          @if (periodDays() > report.keptDays) {
            <p class="mt-3 text-xs text-ink-subtle">
              {{ kept(report.keptDays) }}
            </p>
          }
        </div>
      } @else if (searches.slow()) {
        <ui-skeleton class="mt-2 block h-5" />
      }
    </section>

    @if (!searches.report.error() && searches.shown(); as report) {
      @if (report.searches) {
        <div
          class="mt-6 grid items-start gap-6 transition-opacity md:grid-cols-2"
          [class.opacity-50]="searches.slow()"
          [attr.aria-busy]="searches.report.isLoading()"
        >
          <app-ranked-card
            [heading]="text.mostFrequent"
            [lines]="lines(report.queries)"
            [empty]="text.none"
            [moreLabel]="moreLabel(report.queries)"
            [busy]="searches.report.isLoading()"
            (more)="queries.deepen()"
          />
          <app-ranked-card
            [heading]="text.foundNothing"
            [lines]="lines(report.empty)"
            [empty]="text.allFound"
            [moreLabel]="moreLabel(report.empty)"
            [busy]="searches.report.isLoading()"
            (more)="empty.deepen()"
          />
        </div>
      }
    }
  `,
})
export class SearchesCards {
  readonly period = input.required<StatisticsPeriod>();

  private readonly statistics = inject(StatisticsService);
  private readonly allText = inject(ADMIN_STATISTICS_TEXT);
  protected readonly text = this.allText.searches;
  protected readonly loadError = this.allText.loadError;

  /** How deep each list is read; a new period starts both from the top. */
  protected readonly queries = listDepth(this.period);
  protected readonly empty = listDepth(this.period);

  protected readonly searches = periodReport(
    () => ({
      ...this.period(),
      queries: this.queries.depth(),
      empty: this.empty.depth(),
    }),
    (query) => this.statistics.searches(query),
  );

  /** The days picked, both ends counted: past the kept days, the earlier
   * part of the period has no searches left to show. */
  protected readonly periodDays = computed(() => {
    const { from, to } = this.period();
    return (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
  });

  protected lines({ ranked }: RankedReport): RankedLine[] {
    return ranked.map(({ query, count }) => ({ label: query, count }));
  }

  protected moreLabel(list: RankedReport): string | null {
    const count = moreToRead(list);
    return count ? fillText(this.allText.more, { count }) : null;
  }

  protected split({ searches, suggested }: SearchesReport): string {
    const share = Math.round((suggested / searches) * 100);
    return fillText(this.text.split, { count: searches, share });
  }

  protected kept(days: number): string {
    return fillText(this.text.kept, { count: days });
  }
}
