import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { OpeningBeacon } from './opening-beacon';

type Navigation = { id: number; trigger: 'imperative' | 'popstate' };

function beacon(
  navigation: Navigation | null,
  { platform = 'browser', load = 'navigate' } = {},
) {
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
    { type: load } as unknown as PerformanceEntry,
  ]);
  const last = signal(navigation);
  TestBed.configureTestingModule({
    providers: [
      { provide: PLATFORM_ID, useValue: platform },
      { provide: Router, useValue: { lastSuccessfulNavigation: last } },
    ],
  });
  const openings = TestBed.inject(OpeningBeacon);
  const record = vi.fn(
    async (_input: { body: { page: string; slug: string } }) => ({ ok: true }),
  );
  (openings as unknown as { client: { record: typeof record } }).client = {
    record,
  };
  return { openings, record, last };
}

const slugs = (record: ReturnType<typeof beacon>['record']) =>
  record.mock.calls.map(([call]) => call.body.slug);

describe('OpeningBeacon', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends the page and its slug', () => {
    const { openings, record } = beacon({ id: 2, trigger: 'imperative' });

    openings.opened('product', 'hafen-espresso');

    expect(record).toHaveBeenCalledExactlyOnceWith({
      body: { page: 'product', slug: 'hafen-espresso' },
    });
  });

  it('sends the page reported last once, and again after another', () => {
    const { openings, record } = beacon({ id: 2, trigger: 'imperative' });

    openings.opened('category', 'coffee-beans');
    openings.opened('category', 'coffee-beans');
    openings.opened('product', 'hafen-espresso');
    openings.opened('category', 'coffee-beans');

    expect(slugs(record)).toEqual([
      'coffee-beans',
      'hafen-espresso',
      'coffee-beans',
    ]);
  });

  it('sends nothing for a step back or forward within the shop', () => {
    const { openings, record } = beacon({ id: 3, trigger: 'popstate' });

    openings.opened('product', 'hafen-espresso');

    expect(record).not.toHaveBeenCalled();
  });

  it('counts the first load unless the browser reloaded it or stepped to it', () => {
    for (const [load, sent] of [
      ['navigate', 1],
      ['reload', 0],
      ['back_forward', 0],
    ] as const) {
      TestBed.resetTestingModule();
      const { openings, record } = beacon(
        { id: 1, trigger: 'imperative' },
        { load },
      );

      openings.opened('product', 'hafen-espresso');

      expect(record).toHaveBeenCalledTimes(sent);
    }
  });

  it('counts an in-app step after a reloaded first load', () => {
    const { openings, record, last } = beacon(
      { id: 1, trigger: 'imperative' },
      { load: 'reload' },
    );

    openings.opened('product', 'hafen-espresso');
    last.set({ id: 2, trigger: 'imperative' });
    openings.opened('product', 'espresso-dolce');

    expect(slugs(record)).toEqual(['espresso-dolce']);
  });

  it('sends nothing from the server', () => {
    const { openings, record } = beacon(
      { id: 1, trigger: 'imperative' },
      { platform: 'server' },
    );

    openings.opened('product', 'hafen-espresso');

    expect(record).not.toHaveBeenCalled();
  });
});
