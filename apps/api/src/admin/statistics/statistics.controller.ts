import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { adminStatisticsContract } from '@b2b-catalog-platform/shared/admin/statistics';

import { Auth } from '../../platform/auth/auth.decorator';
import { ArrivalReporter } from './arrival-report';
import { FiguresReporter } from './figures-report';
import { InterestReporter } from './interest-report';
import { SearchesReporter } from './searches-report';

/** The shop's statistics, an admin's alone (FR-ADM-24). */
@Controller()
export class AdminStatisticsController {
  constructor(
    private readonly arrivals: ArrivalReporter,
    private readonly searches: SearchesReporter,
    private readonly interest: InterestReporter,
    private readonly figures: FiguresReporter,
  ) {}

  @Auth('admin')
  @Implement(adminStatisticsContract.arrivals)
  arrivalReport() {
    return implement(adminStatisticsContract.arrivals).handler(
      ({ input: { query } }) => this.arrivals.report(query),
    );
  }

  @Auth('admin')
  @Implement(adminStatisticsContract.searches)
  searchReport() {
    return implement(adminStatisticsContract.searches).handler(
      ({ input: { query } }) => this.searches.report(query),
    );
  }

  @Auth('admin')
  @Implement(adminStatisticsContract.interest)
  interestReport() {
    return implement(adminStatisticsContract.interest).handler(
      ({ input: { query } }) => this.interest.report(query),
    );
  }

  @Auth('admin')
  @Implement(adminStatisticsContract.figures)
  figuresReport() {
    return implement(adminStatisticsContract.figures).handler(
      ({ input: { query } }) => this.figures.report(query),
    );
  }
}
