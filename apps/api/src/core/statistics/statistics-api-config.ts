import * as z from 'zod';

/** The statistics' block of `api.json`. Optional whole, as each part has a
 * default. Apart from its loader, which reads the file composed of this
 * shape. */
export const statisticsApiConfigShape = {
  /** Days a search's count is kept (FR-ADM-24): a query may carry what a
   * visitor should not have typed into it, such as a name. */
  searchDays: z.number().int().positive().optional(),
};
