import * as z from 'zod';

import { ARRIVAL_CHANNELS } from '@b2b-catalog-platform/shared/core/statistics';
import type { DeepReadonly } from '@b2b-catalog-platform/shared/platform';

/** The statistics' block of `texts/admin.json` (FR-ADM-24). */
export const adminStatisticsTextShape = {
  page: z.object({ title: z.string(), intro: z.string() }).strict(),
  /** The period picker's options: today, `{count}` days up to today, or
   * `{count}` weeks up to this one. */
  period: z
    .object({
      label: z.string(),
      today: z.string(),
      lastDays: z.string(),
      lastWeeks: z.string(),
    })
    .strict(),
  /** The view switch: its name for a screen reader, and each view. */
  views: z
    .object({
      label: z.string(),
      overview: z.string(),
      arrivals: z.string(),
      searches: z.string(),
    })
    .strict(),
  loadError: z.string(),
  /** `{count}` substituted: how many a further read adds to a list. */
  more: z.string(),
  arrivals: z
    .object({
      heading: z.string(),
      /** `{count}` substituted: the period's total. */
      total: z.string(),
      /** The chart's name for a screen reader and its table, by unit. */
      perDay: z.string(),
      perWeek: z.string(),
      /** `{date}` substituted: a week's Monday. */
      weekOf: z.string(),
      empty: z.string(),
      channels: z
        .object(
          Object.fromEntries(
            ARRIVAL_CHANNELS.map((channel) => [channel, z.string()]),
          ) as Record<(typeof ARRIVAL_CHANNELS)[number], z.ZodString>,
        )
        .strict(),
      /** How to tag the link placed on a map listing or an advertisement. */
      tagging: z
        .object({
          heading: z.string(),
          intro: z.string(),
          map: z.string(),
          ad: z.string(),
          note: z.string(),
          /** How to tell two links of one source apart. */
          campaign: z.string(),
        })
        .strict(),
    })
    .strict(),
  /** What visitors search for, and what found nothing. */
  searches: z
    .object({
      heading: z.string(),
      mostFrequent: z.string(),
      foundNothing: z.string(),
      /** No search counted in the period. */
      none: z.string(),
      /** `{count}` and `{share}` substituted: the period's searches, and the
       * percentage of them that ended on a suggestion. */
      split: z.string(),
      /** Searches counted, none of them empty. */
      allFound: z.string(),
      /** `{count}` substituted: the days search counts are kept, shown when
       * the period reaches further back. */
      kept: z.string(),
    })
    .strict(),
  /** The products and categories opened most, beside their orders. */
  interest: z
    .object({
      heading: z.string(),
      /** `{products}` and `{categories}` substituted: the openings counted
       * in the period, by kind of page. */
      total: z.string(),
      /** No page of either kind opened in the period. */
      none: z.string(),
      products: z.string(),
      categories: z.string(),
      /** A list with nothing in it while the other has. */
      noProducts: z.string(),
      noCategories: z.string(),
      /** `{count}` substituted: the orders in the period holding the line. */
      ordered: z.string(),
    })
    .strict(),
  /** Orders placed, registrations received and inquiries sent. */
  figures: z
    .object({
      heading: z.string(),
      orders: z.string(),
      registrations: z.string(),
      inquiries: z.string(),
      /** `{date}` substituted: the first day anything was counted, shown
       * when the period starts before it. */
      countedSince: z.string(),
    })
    .strict(),
};

export type AdminStatisticsText = DeepReadonly<
  z.infer<z.ZodObject<typeof adminStatisticsTextShape>>
>;
