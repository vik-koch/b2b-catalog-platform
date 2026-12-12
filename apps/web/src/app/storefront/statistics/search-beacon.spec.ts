import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SearchBeacon } from './search-beacon';

function beacon(platform: 'browser' | 'server' = 'browser') {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: platform }],
  });
  const searchBeacon = TestBed.inject(SearchBeacon);
  const record = vi.fn(
    async (_input: { body: { query: string; results: number } }) => ({
      ok: true,
    }),
  );
  (searchBeacon as unknown as { client: { record: typeof record } }).client = {
    record,
  };
  return { searchBeacon, record };
}

describe('SearchBeacon', () => {
  it('sends the query and how many it found', () => {
    const { searchBeacon, record } = beacon();

    searchBeacon.searched('espresso', 3);

    expect(record).toHaveBeenCalledExactlyOnceWith({
      body: { query: 'espresso', results: 3 },
    });
  });

  it('sends a query once while it stays the last one', () => {
    const { searchBeacon, record } = beacon();

    searchBeacon.searched('espresso', 3);
    searchBeacon.searched('espresso', 3);
    searchBeacon.searched('grinder', 0);
    searchBeacon.searched('espresso', 3);

    expect(record.mock.calls.map(([call]) => call.body.query)).toEqual([
      'espresso',
      'grinder',
      'espresso',
    ]);
  });

  it('sends nothing from the server', () => {
    const { searchBeacon, record } = beacon('server');

    searchBeacon.searched('espresso', 3);

    expect(record).not.toHaveBeenCalled();
  });
});
