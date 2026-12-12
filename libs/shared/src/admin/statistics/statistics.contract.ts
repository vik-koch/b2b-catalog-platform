import { oc } from '@orpc/contract';
import * as z from 'zod';

import {
  ARRIVAL_CHANNELS,
  STATISTICS_UNITS,
} from '../../core/statistics/arrivals';
import { commonAuthErrors } from '../../platform/api-error';

const isoDay = z.iso.date();

/** A period as the admin picks it, in days of the shop's time zone. One of
 * up to `STATISTICS_MAX_DAYS` is read by the day; a longer one in whole
 * weeks, Monday to Sunday, its ends moved out to them. */
export const statisticsPeriodSchema = z
  .object({ from: isoDay, to: isoDay })
  .strict()
  .refine(({ from, to }) => from <= to, {
    message: 'The period ends before it starts.',
    path: ['to'],
  });
export type StatisticsPeriod = z.infer<typeof statisticsPeriodSchema>;

const count = z.number().int().nonnegative();

export const arrivalReportSchema = z
  .object({
    unit: z.enum(STATISTICS_UNITS),
    /** Every day or week of the period, the empty ones too, oldest first,
     * each named by its first day. */
    series: z.array(z.object({ start: isoDay, arrivals: count }).strict()),
    /** Every channel, the most arrivals first. */
    channels: z.array(
      z
        .object({
          channel: z.enum(ARRIVAL_CHANNELS),
          count,
          sources: z.array(z.object({ source: z.string(), count }).strict()),
        })
        .strict(),
    ),
  })
  .strict();
export type ArrivalReport = z.infer<typeof arrivalReportSchema>;

const ranked = z.array(z.object({ query: z.string(), count }).strict());

export const searchesReportSchema = z
  .object({
    /** How many days back search counts are kept; earlier ones are gone. */
    keptDays: z.number().int().positive(),
    /** The most frequent queries, most first. */
    queries: ranked,
    /** The most frequent queries that found nothing, most first. */
    empty: ranked,
  })
  .strict();
export type SearchesReport = z.infer<typeof searchesReportSchema>;

export const adminStatisticsContract = {
  arrivals: oc
    .errors(commonAuthErrors)
    .route({
      method: 'GET',
      path: '/admin/statistics/arrivals',
      inputStructure: 'detailed',
      summary:
        'Arrivals by channel, and by day or week (FR-ADM-24, admin only)',
    })
    .input(z.object({ query: statisticsPeriodSchema }))
    .output(arrivalReportSchema),

  searches: oc
    .errors(commonAuthErrors)
    .route({
      method: 'GET',
      path: '/admin/statistics/searches',
      inputStructure: 'detailed',
      summary: 'What visitors searched for (FR-ADM-24, admin only)',
    })
    .input(z.object({ query: statisticsPeriodSchema }))
    .output(searchesReportSchema),
};
