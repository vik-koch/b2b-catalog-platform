import * as z from 'zod';

import { CATALOG_AREA } from '@b2b-catalog-platform/shared/core/catalog';
import { FEATURED_ROW_SIZE } from '@b2b-catalog-platform/shared/storefront/catalog';

import { loadApiConfigBlock } from '../../platform/config/api-config';
import { catalogApiConfigShape } from './catalog-api-config';

/** How many of the main page's places go to featured products. */
export const FEATURED_PLACES = 'FEATURED_PLACES';

export function loadFeaturedPlaces(): number {
  return (
    loadApiConfigBlock(
      CATALOG_AREA,
      z.object(catalogApiConfigShape).strict().optional(),
    )?.featuredPlaces ?? FEATURED_ROW_SIZE
  );
}
