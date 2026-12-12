import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';

import {
  CountedPage,
  OpeningCounter,
} from '../../core/catalog/opening-counter';
import { createOrpcClient } from '../../platform/orpc-client';
import { whenShown } from './arrival-beacon';
import { openingContract } from './contract-routes.generated';

/**
 * Tells the shop that a product or category page was opened (FR-ADM-24),
 * from the browser alone. A link or a step within the shop opens a page; a
 * reload, a step back or forward, and a second report of the page reported
 * last (a filter, a sort, a page of the listing) do not.
 */
@Injectable({ providedIn: 'root' })
export class OpeningBeacon extends OpeningCounter {
  private readonly client = createOrpcClient(openingContract);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private last: string | null = null;

  opened(page: CountedPage, slug: string): void {
    if (!this.browser || this.steppedBack()) return;
    const key = `${page}:${slug}`;
    if (key === this.last) return;
    this.last = key;
    whenShown(this.document, () => {
      // Nothing a visitor could act on when the count is lost.
      this.client.record({ body: { page, slug } }).catch(() => undefined);
    });
  }

  /** Read off the navigation that showed the page: the first one is the
   * load itself, which the browser's own timing names. */
  private steppedBack(): boolean {
    const navigation = this.router.lastSuccessfulNavigation();
    if (navigation?.trigger === 'popstate') return true;
    if (navigation && navigation.id !== 1) return false;
    const load = this.document.defaultView?.performance.getEntriesByType(
      'navigation',
    )[0] as PerformanceNavigationTiming | undefined;
    return load?.type === 'reload' || load?.type === 'back_forward';
  }
}
