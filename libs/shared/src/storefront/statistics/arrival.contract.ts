import { oc } from '@orpc/contract';
import * as z from 'zod';

import {
  AD_NETWORKS,
  ARRIVAL_HOST_MAX_LENGTH,
  ARRIVAL_TAG_MAX_LENGTH,
} from '../../core/statistics/arrivals';

const tag = z.string().trim().min(1).max(ARRIVAL_TAG_MAX_LENGTH).optional();

/**
 * What a page sends when a visit begins (NFR-LEGAL-15): the host it came from,
 * the link's campaign tags and which ad network's click id it carried, nothing
 * about the visitor. The host alone, never the address, which may carry what
 * the visitor searched elsewhere; the network alone, never the id.
 */
export const arrivalSchema = z
  .object({
    referrerHost: z
      .string()
      .trim()
      .toLowerCase()
      .max(ARRIVAL_HOST_MAX_LENGTH)
      .optional(),
    source: tag,
    medium: tag,
    /** Tells two links of one source apart, such as two advertisements. */
    campaign: tag,
    adNetwork: z.enum(AD_NETWORKS).optional(),
  })
  .strict();
export type Arrival = z.infer<typeof arrivalSchema>;

export const arrivalContract = {
  record: oc
    .route({
      method: 'POST',
      path: '/statistics/arrival',
      inputStructure: 'detailed',
      summary: 'Count a visit that began (FR-ADM-24)',
    })
    .input(z.object({ body: arrivalSchema }))
    .output(z.object({ ok: z.literal(true) })),
};
