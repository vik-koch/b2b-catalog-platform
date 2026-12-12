import { DailyTally } from '../../platform/tally/daily-tally';
import { SearchCountSweep } from './search-count-sweep';

describe('SearchCountSweep', () => {
  it('keeps the last searchDays days, today among them', async () => {
    const tally = {
      today: () => '2026-12-11',
      removeBefore: vi.fn(async () => 3),
    };

    const removed = await new SearchCountSweep(
      tally as unknown as DailyTally,
      90,
    ).sweep();

    expect(tally.removeBefore).toHaveBeenCalledWith(
      ['search', 'search-empty', 'search-suggested'],
      '2026-09-13',
    );
    expect(removed).toBe(3);
  });
});
