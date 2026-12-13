import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import {
  addIsoDays,
  fillText,
  shopTimeZone,
  shopToday,
} from '@b2b-catalog-platform/shared/platform';
import { Segment } from '@b2b-catalog-platform/ui/choices/segment';
import { SegmentGroup } from '@b2b-catalog-platform/ui/choices/segment-group';
import { PageHeader } from '@b2b-catalog-platform/ui/content/page-header';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { RovingGroup } from '@b2b-catalog-platform/ui/core/roving-group';
import { RovingItem } from '@b2b-catalog-platform/ui/core/roving-item';
import { Input } from '@b2b-catalog-platform/ui/inputs/input';
import { SelectInput } from '@b2b-catalog-platform/ui/inputs/select-input';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { usePageSeo } from '../../platform/page-seo';
import { ArrivalsCard } from './arrivals-card';
import { FiguresCard } from './figures-card';
import { InterestCards } from './interest-cards';
import { ReportGroup } from './report-group';
import { SearchesCards } from './searches-cards';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';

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

/** The views, the first shown when the address names none. */
const VIEWS = ['overview', 'arrivals', 'searches'] as const;
type View = (typeof VIEWS)[number];

/** How the shop is doing, how it is found and what visitors look for, over
 * a period the admin picks (FR-ADM-24). An admin's alone. */
@Component({
  selector: 'app-statistics-page',
  imports: [
    RovingGroup,
    RovingItem,
    RouterLink,
    PageHeader,
    SegmentGroup,
    Segment,
    Input,
    SelectInput,
    FiguresCard,
    InterestCards,
    ArrivalsCard,
    SearchesCards,
    ReportGroup,
  ],
  template: `
    <ui-page-header [title]="text.page.title" [intro]="text.page.intro" />

    <div class="max-w-3xl">
      <!-- The view and the period in the address, so a reload, a step back
           or a return from a linked page keeps them. -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav [attr.aria-label]="text.views.label">
          <!-- One stop; an arrow opens the next view, as a choice would. -->
          <div uiSegmentGroup uiRovingGroup [followFocus]="true">
            @for (option of views; track option) {
              <!-- The link inside, stretched over the segment: RouterLink has
                   a state input of its own, which would take the segment's. -->
              <span
                uiSegment
                uiRovingItem
                size="md"
                class="relative"
                [current]="option === current()"
                [state]="option === current() ? 'selected' : 'available'"
              >
                <a
                  class="after:absolute after:inset-0
                         focus-visible:outline-none"
                  routerLink="."
                  [queryParams]="{ view: option === views[0] ? null : option }"
                  queryParamsHandling="merge"
                  [attr.aria-current]="option === current() ? 'page' : null"
                >
                  {{ text.views[option] }}
                </a>
              </span>
            }
          </div>
        </nav>

        <label class="block w-56">
          <span class="sr-only">{{ text.period.label }}</span>
          <ui-select-input>
            <!-- Selected per option: a value bound on the select lands before
                 its options exist, and the browser shows the first. -->
            <select uiInput class="w-full" (change)="pick($event)">
              @for (option of periods; track option.key) {
                <option [value]="option.key" [selected]="option === picked()">
                  {{ periodLabel(option) }}
                </option>
              }
            </select>
          </ui-select-input>
        </label>
      </div>

      <!-- The view asked for loads hidden beside the one shown, which stays
           until the new one has its figures: no empty card in between. -->
      @for (pane of panes(); track pane) {
        <div
          appReportGroup
          class="transition-opacity"
          [hidden]="pane !== shown()"
          [class.opacity-50]="pane === shown() && switching()"
          [attr.aria-busy]="pane === shown() && pane !== current()"
          (ready)="settle(pane)"
        >
          @switch (pane) {
            @case ('overview') {
              <app-figures-card [period]="range()" />
              <app-interest-cards class="mt-6" [period]="range()" />
            }
            @case ('arrivals') {
              <app-arrivals-card [period]="range()" />
            }
            @case ('searches') {
              <app-searches-cards [period]="range()" />
            }
          }
        </div>
      }
    </div>
  `,
})
export class StatisticsPage {
  /** The `view` query parameter; one the page does not know shows the first. */
  readonly view = input<string>();
  /** The `period` query parameter; one the page does not know is the default. */
  readonly period = input<string>();

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly text = inject(ADMIN_STATISTICS_TEXT);
  private readonly config = inject(DEPLOYMENT_CONFIG);

  protected readonly views = VIEWS;
  protected readonly current = computed<View>(() => {
    const asked = this.view();
    return VIEWS.find((view) => view === asked) ?? VIEWS[0];
  });

  /** The view on screen: the first one asked for, then each next one once
   * its reports have answered. Read first after the inputs are bound. */
  protected readonly shown = linkedSignal<View, View>({
    source: this.current,
    computation: (current, previous) => previous?.value ?? current,
  });

  protected readonly panes = computed(() =>
    this.shown() === this.current()
      ? [this.current()]
      : [this.shown(), this.current()],
  );

  /** A view that takes a moment dims the one still shown. */
  protected readonly switching = delayedLoading(
    computed(() => this.shown() !== this.current()),
  );

  protected readonly periods = PERIODS;
  /** Set on picking, before the address it writes comes back as the input. */
  protected readonly picked = linkedSignal<Period>(
    () =>
      PERIODS.find((option) => option.key === this.period()) ?? DEFAULT_PERIOD,
  );

  /** Days in the shop's zone up to today; the API widens a period it reads
   * by the week to whole weeks. */
  protected readonly range = computed(() => {
    const to = shopToday(shopTimeZone(this.config));
    const period = this.picked();
    const back = 'days' in period ? period.days - 1 : 7 * (period.weeks - 1);
    return { from: addIsoDays(to, -back), to };
  });

  constructor() {
    usePageSeo({ name: () => this.text.page.title });
  }

  protected settle(pane: View): void {
    if (pane === this.current()) this.shown.set(pane);
  }

  protected pick(event: Event): void {
    const key = (event.target as HTMLSelectElement).value;
    const picked =
      PERIODS.find((option) => option.key === key) ?? DEFAULT_PERIOD;
    this.picked.set(picked);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { period: picked === DEFAULT_PERIOD ? null : picked.key },
      queryParamsHandling: 'merge',
    });
  }

  protected periodLabel(period: Period): string {
    if (!('days' in period)) {
      return fillText(this.text.period.lastWeeks, { count: period.weeks });
    }
    return period.days === 1
      ? this.text.period.today
      : fillText(this.text.period.lastDays, { count: period.days });
  }
}
