import { oc } from '@orpc/contract';
import * as z from 'zod';

import { ARRIVAL_CHANNELS } from '../../core/statistics/arrivals';
import { STATISTICS_UNITS } from '../../core/statistics/periods';
import {
  RANKED_LISTED,
  RANKED_MAX_LISTED,
} from '../../core/statistics/ranked-lists';
import { commonAuthErrors } from '../../platform/api-error';

const isoDay = z.iso.date();

/** A period as the admin picks it, in days of the shop's time zone. One of
 * up to `STATISTICS_MAX_DAYS` is read by the day; a longer one in whole
 * weeks, Monday to Sunday, its ends moved out to them. */
const periodShape = { from: isoDay, to: isoDay };

const inOrder = ({ from, to }: { from: string; to: string }) => from <= to;
const outOfOrder = {
  message: 'The period ends before it starts.',
  path: ['to'],
};

export const statisticsPeriodSchema = z
  .object(periodShape)
  .strict()
  .refine(inOrder, outOfOrder);
export type StatisticsPeriod = z.infer<typeof statisticsPeriodSchema>;

const listed = z.coerce
  .number()
  .int()
  .positive()
  .max(RANKED_MAX_LISTED)
  .default(RANKED_LISTED);

/** A period, and how deep each of its lists is read. */
export const searchesQuerySchema = z
  .object({ ...periodShape, queries: listed, empty: listed })
  .strict()
  .refine(inOrder, outOfOrder);
export type SearchesQuery = z.input<typeof searchesQuerySchema>;

/** A period, and how deep the products and the categories are read. */
export const interestQuerySchema = z
  .object({ ...periodShape, products: listed, categories: listed })
  .strict()
  .refine(inOrder, outOfOrder);
export type InterestQuery = z.input<typeof interestQuerySchema>;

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
          sources: z.array(
            z
              .object({
                source: z.string(),
                count,
                /** The tagged campaigns among them, the most first. */
                campaigns: z.array(
                  z.object({ campaign: z.string(), count }).strict(),
                ),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict();
export type ArrivalReport = z.infer<typeof arrivalReportSchema>;

const queryList = z
  .object({
    /** As deep as asked, the most frequent first. */
    ranked: z.array(z.object({ query: z.string(), count }).strict()),
    /** How many queries the list holds, read or not. */
    distinct: count,
  })
  .strict();

export const searchesReportSchema = z
  .object({
    /** How many days back search counts are kept; earlier ones are gone. */
    keptDays: z.number().int().positive(),
    /** Every search counted in the period, and those that ended on a
     * suggestion. */
    searches: count,
    suggested: count,
    /** The most frequent queries. */
    queries: queryList,
    /** The most frequent queries that found nothing. */
    empty: queryList,
  })
  .strict();
export type SearchesReport = z.infer<typeof searchesReportSchema>;

const openedList = z
  .object({
    /** As deep as asked, the most opened first: each page by its record's
     * current slug and name, and the orders in the period that held it. */
    ranked: z.array(
      z
        .object({ slug: z.string(), name: z.string(), count, ordered: count })
        .strict(),
    ),
    /** How many records the list holds, read or not. */
    distinct: count,
  })
  .strict();

export const interestReportSchema = z
  .object({
    /** Every opening counted in the period, by kind of page. */
    productOpenings: count,
    categoryOpenings: count,
    products: openedList,
    categories: openedList,
  })
  .strict();
export type InterestReport = z.infer<typeof interestReportSchema>;

export const figuresReportSchema = z
  .object({
    /** Read from the orders, so the period's whole history. */
    orders: count,
    /** Counted as they arrived, so none before `countedSince`. */
    registrations: count,
    inquiries: count,
    /** The first day the shop counted anything; null before then. */
    countedSince: isoDay.nullable(),
  })
  .strict();
export type FiguresReport = z.infer<typeof figuresReportSchema>;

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
    .input(z.object({ query: searchesQuerySchema }))
    .output(searchesReportSchema),

  interest: oc
    .errors(commonAuthErrors)
    .route({
      method: 'GET',
      path: '/admin/statistics/interest',
      inputStructure: 'detailed',
      summary:
        'The products and categories opened most, and how often each was ordered (FR-ADM-24, admin only)',
    })
    .input(z.object({ query: interestQuerySchema }))
    .output(interestReportSchema),

  figures: oc
    .errors(commonAuthErrors)
    .route({
      method: 'GET',
      path: '/admin/statistics/figures',
      inputStructure: 'detailed',
      summary:
        'Orders placed, registrations received and inquiries sent (FR-ADM-24, admin only)',
    })
    .input(z.object({ query: statisticsPeriodSchema }))
    .output(figuresReportSchema),
};
