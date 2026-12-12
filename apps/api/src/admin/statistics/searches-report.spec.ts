import { SEARCHES_LISTED } from '@b2b-catalog-platform/shared/core/statistics';

import { DailyTally } from '../../platform/tally/daily-tally';
import { SearchesReporter } from './searches-report';

describe('SearchesReporter', () => {
  const tally = { totals: vi.fn() };
  const reporter = new SearchesReporter(tally as unknown as DailyTally, 90);

  beforeEach(() => {
    tally.totals.mockImplementation(async (kind: string) =>
      kind === 'search'
        ? [
            { key: 'espresso', count: 3 },
            { key: 'beans', count: 3 },
            { key: 'grinder', count: 7 },
          ]
        : [{ key: 'esspreso', count: 2 }],
    );
  });

  it('reads the same days as the arrivals', async () => {
    await reporter.report({ from: '2026-09-16', to: '2026-12-10' });

    expect(tally.totals).toHaveBeenCalledWith(
      'search',
      '2026-09-14',
      '2026-12-13',
    );
  });

  it('ranks the queries, most first, a tie by the query', async () => {
    const report = await reporter.report({
      from: '2026-12-04',
      to: '2026-12-10',
    });

    expect(report).toEqual({
      keptDays: 90,
      queries: [
        { query: 'grinder', count: 7 },
        { query: 'beans', count: 3 },
        { query: 'espresso', count: 3 },
      ],
      empty: [{ query: 'esspreso', count: 2 }],
    });
  });

  it('lists only the most frequent', async () => {
    tally.totals.mockResolvedValue(
      Array.from({ length: SEARCHES_LISTED + 5 }, (_, i) => ({
        key: `query ${i}`,
        count: i + 1,
      })),
    );

    const report = await reporter.report({
      from: '2026-12-04',
      to: '2026-12-10',
    });

    expect(report.queries).toHaveLength(SEARCHES_LISTED);
    expect(report.queries[0].count).toBe(SEARCHES_LISTED + 5);
  });
});
