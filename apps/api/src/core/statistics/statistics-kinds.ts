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
  return isChannel(channel) && colon > 0
    ? { channel, source: key.slice(colon + 1) }
    : null;
}

/** A visit that came by a tagged campaign, beside its source. */
export interface ArrivalCampaign extends ArrivalSource {
  readonly campaign: string;
}

/** The tally kind for a visit's campaign, counted beside `arrival`. Its key
 * is a JSON triple, as a source and a campaign may each hold a colon. */
export const ARRIVAL_CAMPAIGN_KIND = 'arrival-campaign';

export function arrivalCampaignKey({
  channel,
  source,
  campaign,
}: ArrivalCampaign): string {
  return JSON.stringify([channel, source, campaign]);
}

/** The key read back; null for one no channel names any more. */
export function readArrivalCampaignKey(key: string): ArrivalCampaign | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(key);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== 3) return null;
  const [channel, source, campaign] = parsed as unknown[];
  return isChannel(channel) &&
    typeof source === 'string' &&
    typeof campaign === 'string'
    ? { channel, source, campaign }
    : null;
}

function isChannel(value: unknown): value is ArrivalChannel {
  return (ARRIVAL_CHANNELS as readonly unknown[]).includes(value);
}

/** The tally kinds for a search: every one, those that found nothing and
 * those that ended on a suggestion. The key is the query as the search ran
 * it. */
export const SEARCH_KINDS = {
  all: 'search',
  empty: 'search-empty',
  suggested: 'search-suggested',
} as const;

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
