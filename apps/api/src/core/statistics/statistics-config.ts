import * as z from 'zod';

import {
  DEFAULT_SEARCH_DAYS,
  STATISTICS_AREA,
} from '@b2b-catalog-platform/shared/core/statistics';

import { loadApiConfigBlock } from '../../platform/config/api-config';
import { statisticsApiConfigShape } from './statistics-api-config';

/** How many days search counts are kept. */
export const SEARCH_DAYS = 'SEARCH_DAYS';

export function loadSearchDays(): number {
  return (
    loadApiConfigBlock(
      STATISTICS_AREA,
      z.object(statisticsApiConfigShape).strict().optional(),
    )?.searchDays ?? DEFAULT_SEARCH_DAYS
  );
}
