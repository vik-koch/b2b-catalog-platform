import { oc } from '@orpc/contract';
import * as z from 'zod';

import { SEARCH_WAYS } from '../../core/statistics/searches';
import { SEARCH_QUERY_MAX_LENGTH } from '../../platform/search';

/**
 * What a finished search sends (NFR-LEGAL-15): the query as typed, how many
 * products it found and where it ended, with nothing about the visitor. The
 * API counts the query as it ran it.
 */
export const searchReportSchema = z
  .object({
    query: z.string().max(SEARCH_QUERY_MAX_LENGTH),
    results: z.number().int().nonnegative(),
    /** Absent from a page loaded before the field reported too. */
    via: z.enum(SEARCH_WAYS).default('results'),
  })
  .strict();
export type SearchReport = z.infer<typeof searchReportSchema>;

export const searchReportContract = {
  record: oc
    .route({
      method: 'POST',
      path: '/statistics/search',
      inputStructure: 'detailed',
      summary: 'Count a search and whether it found anything (FR-ADM-24)',
    })
    .input(z.object({ body: searchReportSchema }))
    .output(z.object({ ok: z.literal(true) })),
};
