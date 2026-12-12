import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  DOCUMENT,
  inject,
  Injectable,
  PLATFORM_ID,
} from '@angular/core';

import { AD_CLICK_IDS } from '@b2b-catalog-platform/shared/core/statistics';
import { Arrival } from '@b2b-catalog-platform/shared/storefront/statistics';

import { createOrpcClient } from '../../platform/orpc-client';
import { arrivalContract } from './contract-routes.generated';

/** What the browser says about the load that opened the page. */
export interface PageLoad {
  /** The address in the bar, campaign tag included. */
  readonly url: string;
  /** `document.referrer`: empty when the link sent none. */
  readonly referrer: string;
  /** The navigation timing's type: `navigate`, `reload`, `back_forward`. */
  readonly type: string | undefined;
}

/**
 * The arrival a page load reports, or null when it is no new visit
 * (NFR-LEGAL-15): a reload or a step back keeps the first load's referrer, and
 * a load from the shop's own pages (a link opened in a new tab) was counted
 * when that visit began. Only the referrer's host, the campaign tag and which
 * ad network's click id the address carries leave the page, never the id.
 */
export function arrivalOf({ url, referrer, type }: PageLoad): Arrival | null {
  if (type === 'reload' || type === 'back_forward') return null;
  const page = new URL(url);
  if (page.pathname === '/admin' || page.pathname.startsWith('/admin/')) {
    return null;
  }
  const from = hostOf(referrer);
  if (from === page.host) return null;
  const tag = (name: string) =>
    page.searchParams.get(`utm_${name}`)?.trim() || undefined;
  const clicked = Object.entries(AD_CLICK_IDS).find(([param]) =>
    page.searchParams.has(param),
  );
  return {
    referrerHost: from?.replace(/:\d+$/, ''),
    source: tag('source'),
    medium: tag('medium'),
    adNetwork: clicked?.[1],
  };
}

function hostOf(address: string): string | undefined {
  try {
    return address ? new URL(address).host : undefined;
  } catch {
    return undefined;
  }
}

/** A document as far as prerendering goes; `prerendering` is newer than
 * some DOM typings. */
type Prerenderable = Pick<Document, 'addEventListener'> & {
  readonly prerendering?: boolean;
};

/**
 * Runs `run` once the page is shown. A browser may load and run a page before
 * anyone opens it, from an address still being typed: such a page waits until
 * it is opened, which may be never.
 */
export function whenShown(document: Prerenderable, run: () => void): void {
  if (!document.prerendering) {
    run();
    return;
  }
  document.addEventListener('prerenderingchange', () => run(), { once: true });
}

/**
 * Tells the shop that a visit began (FR-ADM-24), once per page load and only
 * after the page came alive, so a visitor that runs no script (a crawler, a
 * link preview) is never counted. Stores nothing on the device. The root
 * component injects it.
 */
@Injectable({ providedIn: 'root' })
export class ArrivalBeacon {
  private readonly client = createOrpcClient(arrivalContract);
  private readonly document = inject(DOCUMENT);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => whenShown(this.document, () => this.report()));
  }

  private report(): void {
    const view = this.document.defaultView;
    const navigation = view?.performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined;
    const arrival = arrivalOf({
      url: this.document.location.href,
      referrer: this.document.referrer,
      type: navigation?.type,
    });
    // Nothing a visitor could act on when the count is lost.
    if (arrival) this.client.record({ body: arrival }).catch(() => undefined);
  }
}
