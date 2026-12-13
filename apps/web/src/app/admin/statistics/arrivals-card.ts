import { Component, inject, input } from '@angular/core';

import {
  ArrivalReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { adminCalendarDayFormat } from '../platform/dates/admin-date';
import { periodReport } from './period-report';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { StatisticsService } from './statistics.service';
import { RankedLine, RankedList } from './ui/ranked-list';
import { SeriesBar, SeriesBars } from './ui/series-bars';

/**
 * Where visits came from over the period (FR-ADM-24): by day or week, and by
 * channel with its sources and their campaigns; beneath, how to tag the links
 * whose channel only a campaign tag tells.
 */
@Component({
  selector: 'app-arrivals-card',
  host: { class: 'block' },
  imports: [Card, Skeleton, ErrorText, SeriesBars, RankedList],
  template: `
    <section uiCard>
      <h2 class="text-base font-medium">{{ text.heading }}</h2>
      @if (arrivals.report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (arrivals.shown(); as report) {
        <div
          class="transition-opacity"
          [class.opacity-50]="arrivals.slow()"
          [attr.aria-busy]="arrivals.report.isLoading()"
        >
          <p class="mt-1 mb-5 text-sm text-ink-subtle">
            {{ fill(text.total, total(report)) }}
          </p>
          @if (total(report) === 0) {
            <p class="text-sm">{{ text.empty }}</p>
          } @else {
            <!-- One bar says no more than the total above it. -->
            @if (report.series.length > 1) {
              <app-series-bars
                [bars]="bars(report)"
                [caption]="report.unit === 'day' ? text.perDay : text.perWeek"
              />
            }
            <app-ranked-list class="mt-8 block" [lines]="lines(report)" />
          }
        </div>
      } @else if (arrivals.slow()) {
        <ui-skeleton class="mt-4 block h-40" />
      }
    </section>

    <section class="mt-8 text-sm">
      <h2 class="mb-1 text-base font-medium">{{ text.tagging.heading }}</h2>
      <p class="mb-2 text-ink-subtle">{{ text.tagging.intro }}</p>
      <ul class="mb-2 flex flex-col gap-1 font-mono text-xs">
        <li>{{ text.tagging.map }}</li>
        <li>{{ text.tagging.ad }}</li>
      </ul>
      <p class="text-ink-subtle">{{ text.tagging.note }}</p>
      <p class="mt-2 text-ink-subtle">{{ text.tagging.campaign }}</p>
    </section>
  `,
})
export class ArrivalsCard {
  readonly period = input.required<StatisticsPeriod>();

  private readonly statistics = inject(StatisticsService);
  private readonly allText = inject(ADMIN_STATISTICS_TEXT);
  protected readonly text = this.allText.arrivals;
  protected readonly loadError = this.allText.loadError;
  private readonly dayFormat = adminCalendarDayFormat(
    inject(DEPLOYMENT_CONFIG).locale,
  );

  protected readonly arrivals = periodReport(this.period, (period) =>
    this.statistics.arrivals(period),
  );

  protected fill(template: string, count: number): string {
    return fillText(template, { count });
  }

  protected total(report: ArrivalReport): number {
    return report.channels.reduce((sum, { count }) => sum + count, 0);
  }

  protected bars(report: ArrivalReport): SeriesBar[] {
    return report.series.map(({ start, arrivals }) => {
      const label = this.dayFormat.format(new Date(`${start}T00:00:00Z`));
      const name =
        report.unit === 'week'
          ? fillText(this.text.weekOf, { date: label })
          : label;
      return { label, value: arrivals, title: `${name}: ${arrivals}` };
    });
  }

  protected lines(report: ArrivalReport): RankedLine[] {
    return report.channels.map(({ channel, count, sources }) => ({
      label: this.text.channels[channel],
      count,
      sources,
    }));
  }
}
