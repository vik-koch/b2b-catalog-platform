import { inject, InjectionToken } from '@angular/core';

import { STATISTICS_AREA } from '@b2b-catalog-platform/shared/core/statistics';

import { ADMIN_TEXT, adminTextBlock } from '../../platform/config/admin-text';
import type { AdminStatisticsText } from './statistics-text.type';

/** Resolves only behind `adminTextGuard`, as `ADMIN_TEXT` does. */
export const ADMIN_STATISTICS_TEXT = new InjectionToken<AdminStatisticsText>(
  'ADMIN_STATISTICS_TEXT',
  {
    providedIn: 'root',
    factory: () =>
      adminTextBlock<AdminStatisticsText>(inject(ADMIN_TEXT), STATISTICS_AREA),
  },
);
