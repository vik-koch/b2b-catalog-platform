import type {
  OrderingConfig,
  WeekDay,
} from '@b2b-catalog-platform/shared/core/ordering';
import type { SiteConfig } from '@b2b-catalog-platform/shared/core/site';
import type { DeploymentConfig } from '@b2b-catalog-platform/shared/platform';

import type { StructuredNode } from '../../platform/page-seo';

const DAY_NAMES: Record<WeekDay, string> = {
  Mo: 'Monday',
  Tu: 'Tuesday',
  We: 'Wednesday',
  Th: 'Thursday',
  Fr: 'Friday',
  Sa: 'Saturday',
  Su: 'Sunday',
};

/** What follows the scheme, decoded: `tel:+49%2040` is a number to dial. */
function addressOf(href: string, scheme: string): string | null {
  if (!href.startsWith(scheme)) return null;
  return decodeURIComponent(href.slice(scheme.length)) || null;
}

/**
 * The business behind the main page (NFR-SEO-07): who sells, how to reach it
 * as the footer lists, where else it is, and where goods are collected with
 * the hours the deployment gives them.
 */
export function businessNode(
  origin: string,
  config: DeploymentConfig,
  site: SiteConfig,
  ordering: OrderingConfig,
): StructuredNode {
  const { branding, seller } = config;
  const contact = config.contact ?? [];
  const telephone = contact
    .map((entry) => addressOf(entry.href, 'tel:'))
    .find((value) => value !== null);
  const email = contact
    .map((entry) => addressOf(entry.href, 'mailto:'))
    .find((value) => value !== null);
  // A messenger's link reaches the shop too, but is no profile of it.
  const contactPoint = contact
    .filter((entry) => entry.href.startsWith('https:'))
    .map((entry) => ({
      '@type': 'ContactPoint',
      name: entry.label,
      url: entry.href,
    }));
  const sameAs = (site.elsewhere ?? []).map((link) => link.url);
  const location = (ordering.pickup?.locations ?? []).map((place) => ({
    '@type': 'Place',
    name: place.name,
    address: place.address,
    ...(place.mapUrl ? { hasMap: place.mapUrl } : {}),
    ...(place.hours?.length
      ? {
          openingHoursSpecification: place.hours.map((stretch) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: stretch.days.map(
              (day) => `https://schema.org/${DAY_NAMES[day]}`,
            ),
            opens: stretch.opens,
            closes: stretch.closes,
          })),
        }
      : {}),
  }));

  return {
    '@type': 'OnlineStore',
    name: branding.name,
    ...(seller ? { legalName: seller.name } : {}),
    description: branding.tagline,
    url: `${origin}/`,
    logo: `${origin}/logo.svg`,
    ...(branding.shareImage
      ? { image: `${origin}/${branding.shareImage}` }
      : {}),
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    ...(contactPoint.length ? { contactPoint } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(location.length ? { location } : {}),
  };
}
