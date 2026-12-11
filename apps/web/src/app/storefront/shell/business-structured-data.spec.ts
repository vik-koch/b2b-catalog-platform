import type { OrderingConfig } from '@b2b-catalog-platform/shared/core/ordering';
import type { SiteConfig } from '@b2b-catalog-platform/shared/core/site';

import { defaultDeploymentConfig } from '../../platform/config/deployment-config.fixture';
import { businessNode } from './business-structured-data';

const origin = 'https://shop.example';
const config = defaultDeploymentConfig;
const site = config.site as SiteConfig;
const ordering = config.ordering as OrderingConfig;

describe('businessNode (NFR-SEO-07)', () => {
  it('names the shop, the seller and how to reach them', () => {
    const node = businessNode(
      origin,
      {
        ...config,
        contact: [
          { href: 'tel:+49401234567', label: '+49 40', glyph: 'phone' },
          { href: 'mailto:a%40b.example', label: 'Mail', glyph: 'mail' },
          { href: 'https://t.me/shop', label: 'Telegram', glyph: 'send' },
        ],
      },
      site,
      ordering,
    );
    expect(node).toMatchObject({
      '@type': 'OnlineStore',
      name: config.branding.name,
      legalName: config.seller?.name,
      url: 'https://shop.example/',
      telephone: '+49401234567',
      email: 'a@b.example',
      contactPoint: [
        { '@type': 'ContactPoint', name: 'Telegram', url: 'https://t.me/shop' },
      ],
      sameAs: (site.elsewhere ?? []).map((link) => link.url),
    });
  });

  it('gives each pickup location its address and hours', () => {
    const node = businessNode(origin, config, site, {
      ...ordering,
      pickup: {
        locations: [
          {
            key: 'depot',
            name: 'Depot',
            address: 'Kai 1, 20457 Hamburg',
            hours: [{ days: ['Tu', 'Th'], opens: '09:00', closes: '13:00' }],
          },
          { key: 'yard', name: 'Yard', address: 'Weg 2' },
        ],
      },
    });
    expect(node['location']).toEqual([
      {
        '@type': 'Place',
        name: 'Depot',
        address: 'Kai 1, 20457 Hamburg',
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: [
              'https://schema.org/Tuesday',
              'https://schema.org/Thursday',
            ],
            opens: '09:00',
            closes: '13:00',
          },
        ],
      },
      { '@type': 'Place', name: 'Yard', address: 'Weg 2' },
    ]);
  });

  it('leaves out what the deployment does not name', () => {
    const node = businessNode(
      origin,
      { ...config, contact: undefined },
      { ...site, elsewhere: undefined },
      { ...ordering, pickup: undefined },
    );
    for (const key of [
      'telephone',
      'email',
      'contactPoint',
      'sameAs',
      'location',
    ]) {
      expect(node).not.toHaveProperty(key);
    }
  });
});
