import {
  afterRenderEffect,
  computed,
  Directive,
  output,
  signal,
  untracked,
} from '@angular/core';

import type { PeriodReport } from './period-report';

/**
 * The reports read inside an element: each card's `periodReport` joins the
 * nearest group, and the group says when all of them have a first answer,
 * figures or an error. The page holds a view back until then.
 */
@Directive({ selector: '[appReportGroup]' })
export class ReportGroup {
  private readonly reports = signal<readonly PeriodReport<unknown>[]>([]);

  /** None joined yet is not settled: the cards join as they are created. */
  private readonly settled = computed(() => {
    const reports = this.reports();
    return (
      reports.length > 0 &&
      reports.every(
        ({ report, shown }) =>
          shown() !== undefined || report.error() !== undefined,
      )
    );
  });

  readonly ready = output<void>();

  constructor() {
    // After a render, not before: a card's resource read before its inputs
    // are bound fails on the missing input, which would pass for an answer.
    afterRenderEffect(() => {
      if (this.settled()) untracked(() => this.ready.emit());
    });
  }

  join(report: PeriodReport<unknown>): void {
    this.reports.update((reports) => [...reports, report]);
  }
}
