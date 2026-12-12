import { DailyTally } from '../../platform/tally/daily-tally';
import { SearchesReporter } from './searches-report';

describe('SearchesReporter', () => {
  const tally = { top: vi.fn(), summary: vi.fn() };
  const reporter = new SearchesReporter(tally as unknown as DailyTally, 90);
  const week = { from: '2026-12-04', to: '2026-12-10' };

  beforeEach(() => {
    tally.top.mockImplementation(async (kind: string) =>
      kind === 'search'
        ? [
            { key: 'grinder', count: 7 },
            { key: 'beans', count: 3 },
          ]
        : [{ key: 'esspreso', count: 2 }],
    );
    tally.summary.mockImplementation(
      async (kind: string) =>
        ({
          search: { keys: 40, count: 120 },
          'search-empty': { keys: 9, count: 15 },
          'search-suggested': { keys: 25, count: 70 },
        })[kind],
    );
  });

  it('reads the same days as the arrivals', async () => {
    await reporter.report({
      from: '2026-09-16',
      to: '2026-12-10',
      queries: 20,
      empty: 20,
    });

    expect(tally.top).toHaveBeenCalledWith(
      'search',
      { from: '2026-09-14', end: '2026-12-13' },
      20,
    );
  });

  it('reads each list as deep as asked', async () => {
    await reporter.report({ ...week, queries: 70, empty: 20 });

    expect(tally.top).toHaveBeenCalledWith(
      'search',
      { from: '2026-12-04', end: '2026-12-10' },
      70,
    );
    expect(tally.top).toHaveBeenCalledWith(
      'search-empty',
      { from: '2026-12-04', end: '2026-12-10' },
      20,
    );
  });

  it('answers with the lists, their sizes and the suggested share', async () => {
    const report = await reporter.report({ ...week, queries: 20, empty: 20 });

    expect(report).toEqual({
      keptDays: 90,
      searches: 120,
      suggested: 70,
      queries: {
        ranked: [
          { query: 'grinder', count: 7 },
          { query: 'beans', count: 3 },
        ],
        distinct: 40,
      },
      empty: { ranked: [{ query: 'esspreso', count: 2 }], distinct: 9 },
    });
  });
});
