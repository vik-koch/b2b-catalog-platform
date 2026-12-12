import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { adminStatisticsContract } from '@b2b-catalog-platform/shared/admin/statistics';

import { Auth } from '../../platform/auth/auth.decorator';
import { ArrivalReporter } from './arrival-report';

/** The shop's statistics, an admin's alone (FR-ADM-24). */
@Controller()
export class AdminStatisticsController {
  constructor(private readonly arrivals: ArrivalReporter) {}

  @Auth('admin')
  @Implement(adminStatisticsContract.arrivals)
  arrivalReport() {
    return implement(adminStatisticsContract.arrivals).handler(
      ({ input: { query } }) => this.arrivals.report(query),
    );
  }
}
