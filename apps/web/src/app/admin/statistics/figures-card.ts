import { Component, inject, input, resource } from '@angular/core';

import {
  FiguresReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Card } from '@b2b-catalog-platform/ui/content/card';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { stableValue } from '../../platform/stable-value';
import { adminCalendarDayFormat } from '../platform/dates/admin-date';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { StatisticsService } from './statistics.service';

/**
 * The shop's own figures over the period (FR-ADM-24): orders placed, read
 * from the orders, and registrations and inquiries, counted as they arrive,
 * so the card says from when where the period reaches further back.
 */
@Component({
  selector: 'app-figures-card',
  host: { class: 'block' },
  imports: [Card, Skeleton, ErrorText],
  template: `
    <section uiCard>
      <h2 class="text-base font-medium">{{ text.heading }}</h2>
      @if (report.error()) {
        <p uiErrorText class="mt-3">{{ loadError }}</p>
      } @else if (shown(); as figures) {
        <div
          class="transition-opacity"
          [class.opacity-50]="dimmed()"
          [attr.aria-busy]="report.isLoading()"
        >
          <dl class="mt-4 grid gap-4 sm:grid-cols-3">
            @for (figure of tiles(figures); track figure.label) {
              <div>
                <dt class="text-sm text-ink-subtle">{{ figure.label }}</dt>
                <dd class="mt-1 text-2xl font-medium tabular-nums">
                  {{ figure.count }}
                </dd>
              </div>
            }
          </dl>
          @if (countedFrom(figures); as since) {
            <p class="mt-4 text-xs text-ink-subtle">{{ since }}</p>
          }
        </div>
      } @else if (showSkeleton()) {
        <ui-skeleton class="mt-4 block h-16" />
      }
    </section>
  `,
})
export class FiguresCard {
  readonly period = input.required<StatisticsPeriod>();

  private readonly statistics = inject(StatisticsService);
  private readonly allText = inject(ADMIN_STATISTICS_TEXT);
  protected readonly text = this.allText.figures;
  protected readonly loadError = this.allText.loadError;
  private readonly dayFormat = adminCalendarDayFormat(
    inject(DEPLOYMENT_CONFIG).locale,
  );

  protected readonly report = resource({
    params: () => this.period(),
    loader: ({ params }) => this.statistics.figures(params),
  });

  /** Held while the next period loads, so the card keeps its height. */
  protected readonly shown = stableValue(this.report);
  protected readonly showSkeleton = delayedLoading(this.report.isLoading);
  protected readonly dimmed = delayedLoading(this.report.isLoading);

  protected tiles(figures: FiguresReport) {
    return [
      { label: this.text.orders, count: figures.orders },
      { label: this.text.registrations, count: figures.registrations },
      { label: this.text.inquiries, count: figures.inquiries },
    ];
  }

  /** Where the period starts before the first count, the day the two
   * counted figures begin. */
  protected countedFrom({ countedSince }: FiguresReport): string | null {
    if (!countedSince || this.period().from >= countedSince) return null;
    return fillText(this.text.countedSince, {
      date: this.dayFormat.format(new Date(`${countedSince}T00:00:00Z`)),
    });
  }
}
