import * as z from 'zod';

import { FEATURED_ROW_SIZE } from '@b2b-catalog-platform/shared/storefront/catalog';

/** The catalog's block of `api.json`. Optional whole, as each part has a
 * default. Apart from its loader, which reads the file composed of this
 * shape. */
export const catalogApiConfigShape = {
  /** The main page's places the featured products take (FR-CAT-09); all of
   * them by default. */
  featuredPlaces: z.number().int().min(0).max(FEATURED_ROW_SIZE).optional(),
};
