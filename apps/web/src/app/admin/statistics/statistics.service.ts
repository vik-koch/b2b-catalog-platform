import { Injectable } from '@angular/core';

import {
  ArrivalReport,
  FiguresReport,
  InterestQuery,
  InterestReport,
  SearchesQuery,
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';

import { createOrpcClient } from '../../platform/orpc-client';
import { adminStatisticsContract } from './contract-routes.generated';

/** The shop's statistics, read for a period (FR-ADM-24). */
@Injectable({ providedIn: 'root' })
export class StatisticsService {
  private readonly client = createOrpcClient(adminStatisticsContract);

  arrivals(query: StatisticsPeriod): Promise<ArrivalReport> {
    return this.client.arrivals({ query });
  }

  searches(query: SearchesQuery): Promise<SearchesReport> {
    return this.client.searches({ query });
  }

  interest(query: InterestQuery): Promise<InterestReport> {
    return this.client.interest({ query });
  }

  figures(query: StatisticsPeriod): Promise<FiguresReport> {
    return this.client.figures({ query });
  }
}
