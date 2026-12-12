import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SearchBeacon } from './search-beacon';

function beacon(platform: 'browser' | 'server' = 'browser') {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: platform }],
  });
  const searchBeacon = TestBed.inject(SearchBeacon);
  const record = vi.fn(
    async (_input: {
      body: { query: string; results: number; via: string };
    }) => ({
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

    searchBeacon.searched('espresso', 3, 'results');

    expect(record).toHaveBeenCalledExactlyOnceWith({
      body: { query: 'espresso', results: 3, via: 'results' },
    });
  });

  it('sends a results page once while its query stays the last one', () => {
    const { searchBeacon, record } = beacon();

    searchBeacon.searched('espresso', 3, 'results');
    searchBeacon.searched('espresso', 3, 'results');
    searchBeacon.searched('grinder', 0, 'results');
    searchBeacon.searched('espresso', 3, 'results');

    expect(record.mock.calls.map(([call]) => call.body.query)).toEqual([
      'espresso',
      'grinder',
      'espresso',
    ]);
  });

  it('sends every use of the field, and a results page after it', () => {
    const { searchBeacon, record } = beacon();

    searchBeacon.searched('espresso', 3, 'suggestions');
    searchBeacon.searched('espresso', 3, 'suggestions');
    searchBeacon.searched('espresso', 3, 'results');

    expect(record.mock.calls.map(([call]) => call.body.via)).toEqual([
      'suggestions',
      'suggestions',
      'results',
    ]);
  });

  it('sends nothing from the server', () => {
    const { searchBeacon, record } = beacon('server');

    searchBeacon.searched('espresso', 3, 'results');

    expect(record).not.toHaveBeenCalled();
  });
});
