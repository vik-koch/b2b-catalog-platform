import { oc } from '@orpc/contract';
import * as z from 'zod';

import { OPENED_PAGES } from '../../core/statistics/openings';

/** A slug's longest stored form. */
const SLUG_MAX_LENGTH = 255;

/**
 * What a product or category page sends when it is opened (NFR-LEGAL-15):
 * which kind of page and its slug, nothing about the visitor.
 */
export const openingSchema = z
  .object({
    page: z.enum(OPENED_PAGES),
    slug: z.string().min(1).max(SLUG_MAX_LENGTH),
  })
  .strict();
export type Opening = z.infer<typeof openingSchema>;

export const openingContract = {
  record: oc
    .route({
      method: 'POST',
      path: '/statistics/opening',
      inputStructure: 'detailed',
      summary: 'Count an opened product or category page (FR-ADM-24)',
    })
    .input(z.object({ body: openingSchema }))
    .output(z.object({ ok: z.literal(true) })),
};
