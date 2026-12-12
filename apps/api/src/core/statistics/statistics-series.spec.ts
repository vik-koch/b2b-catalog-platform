import {
  STATISTICS_MAX_DAYS,
  STATISTICS_MAX_WEEKS,
} from '@b2b-catalog-platform/shared/core/statistics';

import { periodSeries } from './statistics-series';

describe('periodSeries', () => {
  it('reads a single day as one', () => {
    expect(periodSeries('2026-12-10', '2026-12-10')).toEqual({
      unit: 'day',
      starts: ['2026-12-10'],
      days: { from: '2026-12-10', end: '2026-12-10' },
    });
  });

  it('reads a short period day by day, as picked', () => {
    const series = periodSeries('2026-12-04', '2026-12-10');

    expect(series.unit).toBe('day');
    expect(series.starts).toHaveLength(7);
    expect(series.starts[0]).toBe('2026-12-04');
    expect(series.days).toEqual({ from: '2026-12-04', end: '2026-12-10' });
  });

  it('still reads the longest daily period by the day', () => {
    const series = periodSeries('2026-11-10', '2026-12-10');

    expect(series.starts).toHaveLength(STATISTICS_MAX_DAYS);
    expect(series.unit).toBe('day');
  });

  it('widens a longer period to whole weeks, Monday first', () => {
    // Wednesday 2026-09-16 to Thursday 2026-12-10.
    const series = periodSeries('2026-09-16', '2026-12-10');

    expect(series.unit).toBe('week');
    expect(series.starts[0]).toBe('2026-09-14');
    expect(series.starts.at(-1)).toBe('2026-12-07');
    expect(series.days).toEqual({ from: '2026-09-14', end: '2026-12-13' });
  });

  it('keeps the latest weeks of a period past the limit', () => {
    const series = periodSeries('2000-01-03', '2026-12-14');

    expect(series.starts).toHaveLength(STATISTICS_MAX_WEEKS);
    expect(series.starts.at(-1)).toBe('2026-12-14');
  });
});
