/** Where a visit began (FR-ADM-24). A map listing and an advertisement are
 * told only by the campaign tag on the link the shop placed there. */
export const ARRIVAL_CHANNELS = [
  'search',
  'map',
  'ad',
  'social',
  'website',
  'direct',
] as const;
export type ArrivalChannel = (typeof ARRIVAL_CHANNELS)[number];

/**
 * The ad networks whose links carry a click id in place of a campaign tag, by
 * the parameter each adds. The page sends only which one is present, never
 * the id, which names the click.
 */
export const AD_CLICK_IDS = {
  gclid: 'google',
  gbraid: 'google',
  wbraid: 'google',
  msclkid: 'microsoft',
} as const;
export type AdNetwork = (typeof AD_CLICK_IDS)[keyof typeof AD_CLICK_IDS];
export const AD_NETWORKS = [
  'google',
  'microsoft',
] as const satisfies readonly AdNetwork[];

/** A host name's longest legal form. */
export const ARRIVAL_HOST_MAX_LENGTH = 253;

/** A campaign tag's value: a short name, kept as a key of the day's totals. */
export const ARRIVAL_TAG_MAX_LENGTH = 64;

/** The longest period the report reads: two years of weeks. */
export const STATISTICS_MAX_WEEKS = 105;

/** What a report's bars stand for: a day for a short period, a week beyond. */
export const STATISTICS_UNITS = ['day', 'week'] as const;
export type StatisticsUnit = (typeof STATISTICS_UNITS)[number];

/** The longest period drawn by the day: a month of bars still reads. */
export const STATISTICS_MAX_DAYS = 31;

/** Sources listed per channel; the rest are in the channel's total only. */
export const ARRIVAL_SOURCES_PER_CHANNEL = 10;

/** Queries listed per list; the rest are in no list. */
export const SEARCHES_LISTED = 20;

/** How long search counts are kept when the deployment names no period. */
export const DEFAULT_SEARCH_DAYS = 90;
