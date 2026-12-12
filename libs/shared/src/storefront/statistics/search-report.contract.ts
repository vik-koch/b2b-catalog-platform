import { oc } from '@orpc/contract';
import * as z from 'zod';

import { SEARCH_QUERY_MAX_LENGTH } from '../../platform/search';

/**
 * What a search results page sends (NFR-LEGAL-15): the query as typed and how
 * many products it found, with nothing about the visitor. The API counts the
 * query as it ran it.
 */
export const searchReportSchema = z
  .object({
    query: z.string().max(SEARCH_QUERY_MAX_LENGTH),
    results: z.number().int().nonnegative(),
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
