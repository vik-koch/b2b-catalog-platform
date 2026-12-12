import { Component, computed, inject, input, resource } from '@angular/core';

import {
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';

import { stableValue } from '../../platform/stable-value';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { StatisticsService } from './statistics.service';
import { RankedLine, RankedList } from './ui/ranked-list';

const DAY_MS = 86_400_000;

/**
 * What visitors searched for over the period, and apart from it what found
 * nothing (FR-ADM-24), which is what the catalog or its wording is missing.
 */
@Component({
  selector: 'app-searches-card',
  imports: [Card, Skeleton, ErrorText, RankedList],
  template: `
    <section uiCard>
      <h2 class="text-base font-medium">{{ text.heading }}</h2>
      @if (report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (shown(); as searches) {
        <div
          class="mt-5 transition-opacity"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          @if (searches.queries.length === 0) {
            <p class="text-sm">{{ text.none }}</p>
          } @else {
            <div class="grid gap-8 md:grid-cols-2">
              <div>
                <h3 class="mb-3 text-sm text-ink-subtle">
                  {{ text.mostFrequent }}
                </h3>
                <app-ranked-list [lines]="lines(searches.queries)" />
              </div>
              <div>
                <h3 class="mb-3 text-sm text-ink-subtle">
                  {{ text.foundNothing }}
                </h3>
                @if (searches.empty.length) {
                  <app-ranked-list [lines]="lines(searches.empty)" />
                } @else {
                  <p class="text-sm">{{ text.allFound }}</p>
                }
              </div>
            </div>
          }
          @if (periodDays() > searches.keptDays) {
            <p class="mt-6 text-xs text-ink-subtle">
              {{ kept(searches.keptDays) }}
            </p>
          }
        </div>
      } @else if (showSkeleton()) {
        <ui-skeleton class="mt-4 block h-24" />
      }
    </section>
  `,
})
export class SearchesCard {
  readonly period = input.required<StatisticsPeriod>();

  private readonly statistics = inject(StatisticsService);
  private readonly allText = inject(ADMIN_STATISTICS_TEXT);
  protected readonly text = this.allText.searches;
  protected readonly loadError = this.allText.loadError;

  protected readonly report = resource({
    params: () => this.period(),
    loader: ({ params }) => this.statistics.searches(params),
  });

  /** Held while the next period loads, so the card keeps its height. */
  protected readonly shown = stableValue(this.report);
  protected readonly showSkeleton = delayedLoading(this.report.isLoading);
  protected readonly dimmed = delayedLoading(this.report.isLoading);

  /** The days picked, both ends counted: past the kept days, the earlier
   * part of the period has no searches left to show. */
  protected readonly periodDays = computed(() => {
    const { from, to } = this.period();
    return (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
  });

  protected lines(ranked: SearchesReport['queries']): RankedLine[] {
    return ranked.map(({ query, count }) => ({ label: query, count }));
  }

  protected kept(days: number): string {
    return fillText(this.text.kept, { count: days });
  }
}
