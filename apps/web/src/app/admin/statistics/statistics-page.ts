import { Component, computed, inject, resource, signal } from '@angular/core';

import { ArrivalReport } from '@b2b-catalog-platform/shared/admin/statistics';
import {
  addIsoDays,
  fillText,
  shopTimeZone,
  shopToday,
} from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { PageHeader } from '@b2b-catalog-platform/ui/content/page-header';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { Input } from '@b2b-catalog-platform/ui/inputs/input';
import { SelectInput } from '@b2b-catalog-platform/ui/inputs/select-input';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { usePageSeo } from '../../platform/page-seo';
import { stableValue } from '../../platform/stable-value';
import { adminCalendarDayFormat } from '../platform/dates/admin-date';
import { FiguresCard } from './figures-card';
import { InterestCards } from './interest-cards';
import { SearchesCards } from './searches-cards';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { StatisticsService } from './statistics.service';
import { RankedLine, RankedList } from './ui/ranked-list';
import { SeriesBar, SeriesBars } from './ui/series-bars';

/** The periods offered, up to today: a short one is drawn by the day, a
 * long one by the week (the API decides, by its length). */
const PERIODS = [
  { key: 'today', days: 1 },
  { key: 'days-7', days: 7 },
  { key: 'days-28', days: 28 },
  { key: 'weeks-13', weeks: 13 },
  { key: 'weeks-26', weeks: 26 },
  { key: 'weeks-52', weeks: 52 },
] as const;
type Period = (typeof PERIODS)[number];

/** Four weeks, day by day: a trend, and each day still told apart. */
const DEFAULT_PERIOD: Period = PERIODS[2];

/** How the shop is found and what visitors look for, over a period the admin
 * picks (FR-ADM-24). An admin's alone. */
@Component({
  selector: 'app-statistics-page',
  imports: [
    PageHeader,
    Card,
    Skeleton,
    ErrorText,
    FieldLabel,
    Input,
    SelectInput,
    SeriesBars,
    SearchesCards,
    InterestCards,
    FiguresCard,
    RankedList,
  ],
  template: `
    <ui-page-header [title]="text.page.title" [intro]="text.page.intro" />

    <div class="max-w-3xl">
      <label class="mb-6 block w-56">
        <span uiFieldLabel>{{ text.period.label }}</span>
        <ui-select-input>
          <!-- Selected per option: a value bound on the select lands before
               its options exist, and the browser shows the first. -->
          <select uiInput class="w-full" (change)="pick($event)">
            @for (option of periods; track option.key) {
              <option [value]="option.key" [selected]="option === period()">
                {{ periodLabel(option) }}
              </option>
            }
          </select>
        </ui-select-input>
      </label>

      <section uiCard>
        <h2 class="text-base font-medium">{{ text.arrivals.heading }}</h2>
        @if (report.error()) {
          <p uiErrorText class="mt-3">{{ text.loadError }}</p>
        } @else if (shown(); as arrivals) {
          <!-- The last figures stay while the next period loads, dimmed once
               it takes a moment, so the card keeps its height. -->
          <div
            class="transition-opacity"
            [class.opacity-50]="dimmed()"
            [attr.aria-busy]="report.isLoading()"
          >
            <p class="mt-1 mb-5 text-sm text-ink-subtle">
              {{ fill(text.arrivals.total, total(arrivals)) }}
            </p>
            @if (total(arrivals) === 0) {
              <p class="text-sm">{{ text.arrivals.empty }}</p>
            } @else {
              <!-- One bar says no more than the total above it. -->
              @if (arrivals.series.length > 1) {
                <app-series-bars
                  [bars]="bars(arrivals)"
                  [caption]="
                    arrivals.unit === 'day'
                      ? text.arrivals.perDay
                      : text.arrivals.perWeek
                  "
                />
              }
              <app-ranked-list class="mt-8 block" [lines]="lines(arrivals)" />
            }
          </div>
        } @else if (showSkeleton()) {
          <ui-skeleton class="mt-4 block h-40" />
        }
      </section>

      <app-searches-cards class="mt-6" [period]="range()" />

      <app-interest-cards class="mt-6" [period]="range()" />

      <app-figures-card class="mt-6" [period]="range()" />

      <section class="mt-8 text-sm">
        <h2 class="mb-1 text-base font-medium">
          {{ text.arrivals.tagging.heading }}
        </h2>
        <p class="mb-2 text-ink-subtle">{{ text.arrivals.tagging.intro }}</p>
        <ul class="mb-2 flex flex-col gap-1 font-mono text-xs">
          <li>{{ text.arrivals.tagging.map }}</li>
          <li>{{ text.arrivals.tagging.ad }}</li>
        </ul>
        <p class="text-ink-subtle">{{ text.arrivals.tagging.note }}</p>
      </section>
    </div>
  `,
})
export class StatisticsPage {
  protected readonly text = inject(ADMIN_STATISTICS_TEXT);
  private readonly statistics = inject(StatisticsService);
  private readonly config = inject(DEPLOYMENT_CONFIG);
  private readonly dayFormat = adminCalendarDayFormat(this.config.locale);

  protected readonly periods = PERIODS;
  protected readonly period = signal<Period>(DEFAULT_PERIOD);

  /** Days in the shop's zone up to today; the API widens a period it reads
   * by the week to whole weeks. */
  protected readonly range = computed(() => {
    const to = shopToday(shopTimeZone(this.config));
    const period = this.period();
    const back = 'days' in period ? period.days - 1 : 7 * (period.weeks - 1);
    return { from: addIsoDays(to, -back), to };
  });

  protected readonly report = resource({
    params: () => this.range(),
    loader: ({ params }) => this.statistics.arrivals(params),
  });

  /** Held while the next period loads, so the card keeps its height. */
  protected readonly shown = stableValue(this.report);

  protected readonly showSkeleton = delayedLoading(this.report.isLoading);
  protected readonly dimmed = delayedLoading(this.report.isLoading);

  constructor() {
    usePageSeo({ name: () => this.text.page.title });
  }

  protected pick(event: Event): void {
    const key = (event.target as HTMLSelectElement).value;
    this.period.set(
      PERIODS.find((option) => option.key === key) ?? DEFAULT_PERIOD,
    );
  }

  protected periodLabel(period: Period): string {
    if (!('days' in period)) {
      return this.fill(this.text.period.lastWeeks, period.weeks);
    }
    return period.days === 1
      ? this.text.period.today
      : this.fill(this.text.period.lastDays, period.days);
  }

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
          ? fillText(this.text.arrivals.weekOf, { date: label })
          : label;
      return { label, value: arrivals, title: `${name}: ${arrivals}` };
    });
  }

  protected lines(report: ArrivalReport): RankedLine[] {
    return report.channels.map(({ channel, count, sources }) => ({
      label: this.text.arrivals.channels[channel],
      count,
      sources,
    }));
  }
}
