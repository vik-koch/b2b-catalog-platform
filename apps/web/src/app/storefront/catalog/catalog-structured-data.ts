import type {
  CatalogConfig,
  CategoryCrumb,
  ProductAvailability,
  ProductDetail,
} from '@b2b-catalog-platform/shared/core/catalog';
import {
  currencyFractionDigits,
  MoneyFormat,
} from '@b2b-catalog-platform/shared/platform';

import type { StructuredNode } from '../../platform/page-seo';
import { absoluteUrl } from '../../platform/public-origin';

/** Untracked stock states none: the page shows no badge. */
const AVAILABILITY: Record<ProductAvailability, string | null> = {
  in: 'https://schema.org/InStock',
  low: 'https://schema.org/LimitedAvailability',
  out: null,
};

/**
 * The path the page's breadcrumb shows (NFR-SEO-07), from the catalogue down,
 * each step with its address; the page's own last, unlinked as on screen.
 */
export function breadcrumbNode(
  origin: string,
  catalogRoot: string,
  categories: readonly CategoryCrumb[],
  current?: string,
): StructuredNode {
  const steps = [
    { name: catalogRoot, item: `${origin}/catalog` },
    ...categories.map((crumb) => ({
      name: crumb.name,
      item: `${origin}/catalog/${crumb.slug}`,
    })),
    ...(current ? [{ name: current }] : []),
  ];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      ...step,
    })),
  };
}

/**
 * The product with the offer a guest is shown: the piece's price, which the
 * page opens on. An empty shelf shows no price, so it states no offer.
 */
export function productNode(
  origin: string,
  item: ProductDetail,
  description: string | undefined,
  money: MoneyFormat,
  tax: CatalogConfig['tax'],
): StructuredNode {
  const url = `${origin}/product/${item.slug}`;
  const availability = item.availability && AVAILABILITY[item.availability];
  const offered = item.availability !== 'out';
  const price = (
    item.prices.piece /
    10 ** currencyFractionDigits(money)
  ).toFixed(currencyFractionDigits(money));
  return {
    '@type': 'Product',
    name: item.name,
    url,
    ...(description ? { description } : {}),
    ...(item.images.length
      ? { image: item.images.map((image) => absoluteUrl(origin, image.full)) }
      : {}),
    category: item.category.name,
    ...(offered
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price,
            priceCurrency: money.code,
            ...(availability ? { availability } : {}),
            ...(tax.basis === 'none'
              ? {}
              : {
                  priceSpecification: {
                    '@type': 'UnitPriceSpecification',
                    price,
                    priceCurrency: money.code,
                    valueAddedTaxIncluded: tax.basis === 'included',
                  },
                }),
          },
        }
      : {}),
  };
}
