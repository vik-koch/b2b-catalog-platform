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
import { loadRepeated, whenShown } from './page-load';

/** What the browser says about the load that opened the page. */
export interface PageLoad {
  /** The address in the bar, campaign tag included. */
  readonly url: string;
  /** `document.referrer`: empty when the link sent none. */
  readonly referrer: string;
  /** A reload or a step back or forward, not a new load. */
  readonly repeated: boolean;
}

/**
 * The arrival a page load reports, or null when it is no new visit
 * (NFR-LEGAL-15): a reload or a step back keeps the first load's referrer, and
 * a load from the shop's own pages (a link opened in a new tab) was counted
 * when that visit began. Only the referrer's host, the campaign tags and which
 * ad network's click id the address carries leave the page, never the id.
 */
export function arrivalOf({
  url,
  referrer,
  repeated,
}: PageLoad): Arrival | null {
  if (repeated) return null;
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
    campaign: tag('campaign'),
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
    const arrival = arrivalOf({
      url: this.document.location.href,
      referrer: this.document.referrer,
      repeated: loadRepeated(this.document),
    });
    // Nothing a visitor could act on when the count is lost.
    if (arrival) this.client.record({ body: arrival }).catch(() => undefined);
  }
}
