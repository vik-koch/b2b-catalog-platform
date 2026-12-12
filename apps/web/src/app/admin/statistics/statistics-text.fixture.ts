import * as z from 'zod';

import { STATISTICS_AREA } from '@b2b-catalog-platform/shared/core/statistics';
import { loadConfig } from '@b2b-catalog-platform/shared/node';

import {
  AdminStatisticsText,
  adminStatisticsTextShape,
} from './statistics-text.type';

/** The statistics' block of the fixture's admin text, for specs. */
export const defaultAdminStatisticsText: AdminStatisticsText = loadConfig(
  z.object({ [STATISTICS_AREA]: z.object(adminStatisticsTextShape) }),
  'texts/admin.json',
)[STATISTICS_AREA];
