import { DailyTally } from '../../platform/tally/daily-tally';
import { ArrivalReporter } from './arrival-report';

describe('ArrivalReporter', () => {
  const tally = {
    series: vi.fn(),
    totals: vi.fn(),
  };
  const reporter = new ArrivalReporter(tally as unknown as DailyTally);

  beforeEach(() => {
    tally.series.mockResolvedValue([{ start: '2026-12-07', count: 9 }]);
    tally.totals.mockImplementation(async (kind: string) =>
      kind === 'arrival'
        ? [
            { key: 'search:google', count: 5 },
            { key: 'search:bing', count: 1 },
            { key: 'direct:', count: 3 },
            { key: 'retired:channel', count: 4 },
          ]
        : [],
    );
  });

  it('reads a short period day by day, as picked', async () => {
    tally.series.mockResolvedValue([{ start: '2026-12-09', count: 4 }]);

    const report = await reporter.report({
      from: '2026-12-08',
      to: '2026-12-10',
    });

    expect(tally.series).toHaveBeenCalledWith(
      'arrival',
      { from: '2026-12-08', end: '2026-12-10' },
      'day',
    );
    expect(report.unit).toBe('day');
    expect(report.series).toEqual([
      { start: '2026-12-08', arrivals: 0 },
      { start: '2026-12-09', arrivals: 4 },
      { start: '2026-12-10', arrivals: 0 },
    ]);
  });

  it('reads a long period in whole weeks, an empty one at zero', async () => {
    const report = await reporter.report({
      from: '2026-09-16',
      to: '2026-12-10',
    });

    expect(tally.series).toHaveBeenCalledWith(
      'arrival',
      { from: '2026-09-14', end: '2026-12-13' },
      'week',
    );
    expect(report.unit).toBe('week');
    expect(report.series).toHaveLength(13);
    expect(report.series.at(-1)).toEqual({ start: '2026-12-07', arrivals: 9 });
    expect(report.series[0]).toEqual({ start: '2026-09-14', arrivals: 0 });
  });

  it('lists every channel, most first, a tie in the channels’ order', async () => {
    const report = await reporter.report({
      from: '2026-12-07',
      to: '2026-12-13',
    });

    expect(
      report.channels.map(({ channel, count }) => [channel, count]),
    ).toEqual([
      ['search', 6],
      ['direct', 3],
      ['map', 0],
      ['ad', 0],
      ['social', 0],
      ['website', 0],
    ]);
    expect(report.channels[0].sources).toEqual([
      { source: 'google', count: 5, campaigns: [] },
      { source: 'bing', count: 1, campaigns: [] },
    ]);
    expect(report.channels[1].sources).toEqual([]);
  });

  it('lists the campaigns under their source, the most first', async () => {
    tally.totals.mockImplementation(async (kind: string) =>
      kind === 'arrival'
        ? [
            { key: 'ad:google', count: 9 },
            { key: 'ad:bing', count: 2 },
          ]
        : [
            { key: '["ad","google","autumn"]', count: 2 },
            { key: '["ad","google","spring"]', count: 6 },
            // A source may hold a colon, which the JSON key keeps apart.
            { key: '["ad","bing:ads","x"]', count: 1 },
            { key: '["retired","google","old"]', count: 3 },
            { key: 'not json', count: 3 },
          ],
    );

    const report = await reporter.report({
      from: '2026-12-07',
      to: '2026-12-13',
    });

    expect(tally.totals).toHaveBeenCalledWith('arrival-campaign', {
      from: '2026-12-07',
      end: '2026-12-13',
    });
    const ad = report.channels.find(({ channel }) => channel === 'ad');
    expect(ad?.sources).toEqual([
      {
        source: 'google',
        count: 9,
        campaigns: [
          { campaign: 'spring', count: 6 },
          { campaign: 'autumn', count: 2 },
        ],
      },
      { source: 'bing', count: 2, campaigns: [] },
    ]);
  });
});
