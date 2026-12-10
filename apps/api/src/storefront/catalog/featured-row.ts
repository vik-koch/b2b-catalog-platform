import { isNull, ne, or } from 'drizzle-orm';

import { FEATURED_ROW_SIZE } from '@b2b-catalog-platform/shared/storefront/catalog';

import { products } from '../../core/catalog/catalog-schema';

/**
 * What the main page's row may draw on (FR-CAT-09) beyond being visible:
 * anything but an empty shelf, featured products included. Untracked stock
 * counts as on hand.
 */
export const featuredRowCandidate = or(
  isNull(products.availability),
  ne(products.availability, 'out'),
);

/** The row from two pools, each already in random order: the featured
 * products take the places the deployment gives them, the rest take the
 * others, and either fills what the other leaves open. */
export function drawFeaturedRow<T>(
  featured: readonly T[],
  others: readonly T[],
  featuredPlaces: number,
): T[] {
  const fromOthers = Math.min(
    FEATURED_ROW_SIZE - Math.min(featuredPlaces, featured.length),
    others.length,
  );
  return [
    ...featured.slice(0, FEATURED_ROW_SIZE - fromOthers),
    ...others.slice(0, fromOthers),
  ];
}

/** A copy in random order (Fisher–Yates), so the row does not say which
 * products were featured. */
export function shuffled<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
