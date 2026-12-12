import { inject, resource, ResourceRef, Signal } from '@angular/core';

import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';

import { stableValue } from '../../platform/stable-value';
import { ReportGroup } from './report-group';

/** One statistics report as a card shows it. */
export interface PeriodReport<R> {
  readonly report: ResourceRef<R | undefined>;
  /** The last figures, held while the next read loads so the card keeps its
   * height. */
  readonly shown: Signal<R | undefined>;
  /** True once a read has lasted: the skeleton before any figures, the
   * figures dimmed after. */
  readonly slow: Signal<boolean>;
}

/** Reads a report whenever its params change, and joins the nearest
 * `ReportGroup`. Call in an injection context. */
export function periodReport<P, R>(
  params: () => P,
  load: (params: P) => Promise<R>,
): PeriodReport<R> {
  const report = resource({ params, loader: ({ params }) => load(params) });
  const read: PeriodReport<R> = {
    report,
    shown: stableValue(report),
    slow: delayedLoading(report.isLoading),
  };
  inject(ReportGroup, { optional: true })?.join(read);
  return read;
}
