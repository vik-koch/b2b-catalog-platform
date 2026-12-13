import { Arrival } from '@b2b-catalog-platform/shared/storefront/statistics';

import { ArrivalSource } from '../../core/statistics/statistics-kinds';

/** Campaign mediums that name a map listing or an advertisement; the shop's
 * own links are tagged with these (the admin page says how). */
const MAP_MEDIUMS = new Set(['map', 'maps', 'local']);
const AD_MEDIUMS = new Set(['ad', 'ads', 'cpc', 'ppc', 'paid', 'display']);
const SOCIAL_MEDIUMS = new Set(['social', 'social-network']);

/**
 * Hosts by the name they are counted under. A search engine or network
 * keeps one name over its country domains and subdomains (`www.google.de`
 * and `google.co.uk` are both `google`).
 */
const SEARCH_ENGINES: Record<string, RegExp> = {
  google: /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/,
  bing: /(^|\.)bing\.com$/,
  duckduckgo: /(^|\.)duckduckgo\.com$/,
  ecosia: /(^|\.)ecosia\.org$/,
  yahoo: /(^|\.)yahoo\.[a-z]{2,3}(\.[a-z]{2})?$/,
  yandex: /(^|\.)yandex\.[a-z]{2,3}$/,
  qwant: /(^|\.)qwant\.com$/,
  startpage: /(^|\.)startpage\.com$/,
  brave: /^search\.brave\.com$/,
  baidu: /(^|\.)baidu\.com$/,
};

const SOCIAL_NETWORKS: Record<string, RegExp> = {
  facebook: /(^|\.)(facebook\.com|fb\.me)$/,
  instagram: /(^|\.)instagram\.com$/,
  linkedin: /(^|\.)(linkedin\.com|lnkd\.in)$/,
  x: /(^|\.)(x\.com|twitter\.com|t\.co)$/,
  pinterest: /(^|\.)pinterest\.[a-z]{2,3}(\.[a-z]{2})?$/,
  youtube: /(^|\.)youtube\.com$/,
  reddit: /(^|\.)reddit\.com$/,
  tiktok: /(^|\.)tiktok\.com$/,
  xing: /(^|\.)xing\.com$/,
  vk: /(^|\.)(vk\.com|vk\.ru)$/,
  telegram: /(^|\.)(t\.me|telegram\.org)$/,
};

/** A host name, or nothing for anything a browser would not send. */
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/**
 * Sorts a visit into a channel (FR-ADM-24). A campaign tag decides first, as
 * it is the only thing that tells a map listing or an advertisement from the
 * search engine that shows it; then an ad network's click id; then the host
 * the visit came from; with
 * neither, the visitor typed the address or followed a link that sends none.
 */
export function arrivalSource(arrival: Arrival): ArrivalSource {
  const host = cleanHost(arrival.referrerHost);
  const tagged = arrival.source?.toLowerCase();
  const medium = arrival.medium?.toLowerCase();

  if (medium && MAP_MEDIUMS.has(medium)) {
    return { channel: 'map', source: tagged ?? host ?? '' };
  }
  if (medium && AD_MEDIUMS.has(medium)) {
    return { channel: 'ad', source: tagged ?? host ?? '' };
  }
  // An ad network tags its own links with a click id unless told otherwise,
  // which comes from the search engine's address like a search does.
  if (arrival.adNetwork) {
    return { channel: 'ad', source: tagged ?? arrival.adNetwork };
  }
  if (medium && SOCIAL_MEDIUMS.has(medium)) {
    return {
      channel: 'social',
      source: tagged ?? (host && named(host, SOCIAL_NETWORKS)) ?? host ?? '',
    };
  }
  if (host) {
    const engine = named(host, SEARCH_ENGINES);
    if (engine) return { channel: 'search', source: engine };
    const network = named(host, SOCIAL_NETWORKS);
    if (network) return { channel: 'social', source: network };
    return { channel: 'website', source: tagged ?? host };
  }
  // A tagged link that sent no address: a newsletter, a document, an app.
  if (tagged) return { channel: 'website', source: tagged };
  return { channel: 'direct', source: '' };
}

function cleanHost(host: string | undefined): string | undefined {
  const bare = host?.replace(/^www\./, '');
  return bare && HOST.test(bare) ? bare : undefined;
}

function named(
  host: string,
  table: Record<string, RegExp>,
): string | undefined {
  return Object.entries(table).find(([, pattern]) => pattern.test(host))?.[0];
}

/** The campaign a tagged link names, merged across letter case as the source
 * is. Control characters go: no browser sends them. */
export function campaignOf(arrival: Arrival): string | undefined {
  // eslint-disable-next-line no-control-regex
  const name = arrival.campaign?.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return name ? name.toLowerCase() : undefined;
}
