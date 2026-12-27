import { productDetail } from '../../core/catalog/product.fixture';
import { breadcrumbNode, productNode } from './catalog-structured-data';

const origin = 'https://shop.example';
const euro = { code: 'EUR', locale: 'de-DE' };
const included = { basis: 'included', rate: 19, statedAtPrices: true } as const;

describe('productNode (NFR-SEO-07)', () => {
  it('states the piece price a guest is shown, in decimal', () => {
    const node = productNode(
      origin,
      productDetail(),
      undefined,
      euro,
      included,
    );
    expect(node['offers']).toMatchObject({
      '@type': 'Offer',
      price: '12.50',
      priceCurrency: 'EUR',
      url: 'https://shop.example/product/espresso-roast',
    });
  });

  it('follows the currency’s own minor unit', () => {
    const yen = { code: 'JPY', locale: 'ja-JP' };
    const node = productNode(origin, productDetail(), undefined, yen, included);
    expect(node['offers']).toMatchObject({ price: '1250' });
  });

  it('says whether the price includes tax, and nothing where none is charged', () => {
    const added = { ...included, basis: 'added' } as const;
    const plus = productNode(origin, productDetail(), undefined, euro, added);
    expect(plus['offers']).toMatchObject({
      priceSpecification: { valueAddedTaxIncluded: false },
    });
    const none = productNode(origin, productDetail(), undefined, euro, {
      basis: 'none',
    });
    expect(none['offers']).not.toHaveProperty('priceSpecification');
  });

  it('maps the badge to an availability, and states none untracked', () => {
    const low = productDetail({ availability: 'low' });
    expect(
      productNode(origin, low, undefined, euro, included)['offers'],
    ).toMatchObject({ availability: 'https://schema.org/LimitedAvailability' });
    expect(
      productNode(origin, productDetail(), undefined, euro, included)['offers'],
    ).not.toHaveProperty('availability');
  });

  it('keeps the offer of an empty shelf, stated as out of stock', () => {
    const out = productDetail({ availability: 'out' });
    expect(
      productNode(origin, out, undefined, euro, included)['offers'],
    ).toMatchObject({
      price: '12.50',
      availability: 'https://schema.org/OutOfStock',
    });
  });

  it('names its pictures whole', () => {
    const item = productDetail({
      images: [
        { full: '/media/a.webp', thumb: '/media/a-t.webp', variant: null },
        { full: 'https://cdn.example/b.webp', thumb: '', variant: null },
      ],
    });
    expect(productNode(origin, item, 'Dark.', euro, included)).toMatchObject({
      description: 'Dark.',
      image: [
        'https://shop.example/media/a.webp',
        'https://cdn.example/b.webp',
      ],
    });
  });
});

describe('breadcrumbNode (NFR-SEO-07)', () => {
  it('runs from the catalogue down, the page itself last and unlinked', () => {
    const node = breadcrumbNode(
      origin,
      'Catalogue',
      [{ slug: 'coffee', name: 'Coffee', shortName: null }],
      'Espresso Roast',
    );
    expect(node['itemListElement']).toEqual([
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Catalogue',
        item: 'https://shop.example/catalog',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Coffee',
        item: 'https://shop.example/catalog/coffee',
      },
      { '@type': 'ListItem', position: 3, name: 'Espresso Roast' },
    ]);
  });
});
