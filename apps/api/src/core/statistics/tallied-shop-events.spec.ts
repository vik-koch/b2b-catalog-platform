import { DailyTally } from '../../platform/tally/daily-tally';
import { TalliedShopEvents } from './tallied-shop-events';

describe('TalliedShopEvents', () => {
  it('counts each kind under its own total, with no key', async () => {
    const tally = { add: vi.fn(async () => undefined) };
    const events = new TalliedShopEvents(tally as unknown as DailyTally);

    await events.happened('registration');
    await events.happened('inquiry');

    expect(tally.add.mock.calls).toEqual([
      ['registration', ''],
      ['inquiry', ''],
    ]);
  });

  it('swallows a failed count, so what was counted still goes through', async () => {
    const tally = {
      add: vi.fn(async () => {
        throw new Error('db down');
      }),
    };
    const events = new TalliedShopEvents(tally as unknown as DailyTally);

    await expect(events.happened('inquiry')).resolves.toBeUndefined();
  });
});
