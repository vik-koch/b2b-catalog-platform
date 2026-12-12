import {
  ARRIVAL_CHANNELS,
  ArrivalChannel,
  OpenedPage,
} from '@b2b-catalog-platform/shared/core/statistics';

import { ShopEvent } from '../../platform/shop-events';

/** Where one visit began, as the day's totals keep it. */
export interface ArrivalSource {
  readonly channel: ArrivalChannel;
  /** The engine, network, site or campaign source; empty for a direct visit. */
  readonly source: string;
}

/** The tally kind for a visit that began; its key is `channel:source`. */
export const ARRIVAL_KIND = 'arrival';

export function arrivalKey({ channel, source }: ArrivalSource): string {
  return `${channel}:${source}`;
}

/** The key read back; null for one no channel names any more. */
export function readArrivalKey(key: string): ArrivalSource | null {
  const colon = key.indexOf(':');
  const channel = key.slice(0, colon);
  return colon > 0 && (ARRIVAL_CHANNELS as readonly string[]).includes(channel)
    ? { channel: channel as ArrivalChannel, source: key.slice(colon + 1) }
    : null;
}

/** The tally kinds for a search: every one, those that found nothing and
 * those that ended on a suggestion. The key is the query as the search ran
 * it. */
export const SEARCH_KIND = 'search';
export const EMPTY_SEARCH_KIND = 'search-empty';
export const SUGGESTED_SEARCH_KIND = 'search-suggested';
export const SEARCH_KINDS = [
  SEARCH_KIND,
  EMPTY_SEARCH_KIND,
  SUGGESTED_SEARCH_KIND,
];

/** The tally kinds for an opened page, by its kind; the key is the record's
 * id, so a changed slug keeps its count. */
export const OPENED_KINDS = {
  product: 'product-opened',
  category: 'category-opened',
} as const satisfies Record<OpenedPage, string>;

/** The tally kinds for what an area reports having happened; the key is
 * empty, as only the day's number is kept. */
export const SHOP_EVENT_KINDS = {
  registration: 'registration',
  inquiry: 'inquiry',
} as const satisfies Record<ShopEvent, string>;
