import { excerpt } from '../../../platform/page-seo';

/**
 * A listing described by what it holds (NFR-SEO-06), as categories have no
 * text of their own: its subcategories, or on the lowest level its products.
 * Words from the catalogue alone, so every deployment's language comes free.
 */
export function listingDescription(
  name: string,
  listing: {
    readonly subcategories: readonly { readonly name: string }[];
    readonly items: readonly { readonly name: string }[];
  },
): string | undefined {
  const held = listing.subcategories.length
    ? listing.subcategories
    : listing.items;
  if (!held.length) return undefined;
  return excerpt(`${name}: ${held.map((entry) => entry.name).join(', ')}`);
}
