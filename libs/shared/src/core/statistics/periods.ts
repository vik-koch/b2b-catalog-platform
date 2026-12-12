/** What a report's bars stand for: a day for a short period, a week beyond. */
export const STATISTICS_UNITS = ['day', 'week'] as const;
export type StatisticsUnit = (typeof STATISTICS_UNITS)[number];

/** The longest period drawn by the day: a month of bars still reads. */
export const STATISTICS_MAX_DAYS = 31;

/** The longest period the report reads: two years of weeks. */
export const STATISTICS_MAX_WEEKS = 105;
