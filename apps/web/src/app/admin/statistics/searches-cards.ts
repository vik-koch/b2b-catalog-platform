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
import { listDepth, moreToRead } from './list-depth';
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
      @if (report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (shown(); as searches) {
        <div
          class="transition-opacity"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          <p class="mt-1 text-sm text-ink-subtle">
            {{ searches.searches ? split(searches) : text.none }}
          </p>
          @if (periodDays() > searches.keptDays) {
            <p class="mt-3 text-xs text-ink-subtle">
              {{ kept(searches.keptDays) }}
            </p>
          }
        </div>
      } @else if (showSkeleton()) {
        <ui-skeleton class="mt-2 block h-5" />
      }
    </section>

    @if (!report.error() && shown(); as searches) {
      @if (searches.searches) {
        <div
          class="mt-6 grid items-start gap-6 transition-opacity md:grid-cols-2"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          <app-ranked-card
            [heading]="text.mostFrequent"
            [lines]="lines(searches.queries)"
            [empty]="text.none"
            [moreLabel]="moreLabel(searches.queries)"
            [busy]="report.isLoading()"
            (more)="queries.deepen()"
          />
          <app-ranked-card
            [heading]="text.foundNothing"
            [lines]="lines(searches.empty)"
            [empty]="text.allFound"
            [moreLabel]="moreLabel(searches.empty)"
            [busy]="report.isLoading()"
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

  protected readonly report = resource({
    params: () => ({
      ...this.period(),
      queries: this.queries.depth(),
      empty: this.empty.depth(),
    }),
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
