import { TestBed } from '@angular/core/testing';

import {
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import {
  RANKED_LISTED,
  RANKED_MORE,
} from '@b2b-catalog-platform/shared/core/statistics';

import { SearchesCards } from './searches-cards';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { defaultAdminStatisticsText } from './statistics-text.fixture';
import { StatisticsService } from './statistics.service';

const text = defaultAdminStatisticsText.searches;

const report = (over: Partial<SearchesReport> = {}): SearchesReport => ({
  keptDays: 90,
  searches: 9,
  suggested: 6,
  queries: {
    ranked: [
      { query: 'espresso', count: 7 },
      { query: 'esspreso', count: 2 },
    ],
    distinct: 2,
  },
  empty: { ranked: [{ query: 'esspreso', count: 2 }], distinct: 1 },
  ...over,
});

/** `count` queries ranked, of `distinct` the list holds. */
const deep = (count: number, distinct: number) => ({
  ranked: Array.from({ length: Math.min(count, distinct) }, (_, i) => ({
    query: `query ${i}`,
    count: distinct - i,
  })),
  distinct,
});

async function render(
  answer: (query: object) => Promise<SearchesReport>,
  period: StatisticsPeriod = { from: '2026-11-13', to: '2026-12-10' },
) {
  const searches = vi.fn(answer);
  TestBed.configureTestingModule({
    imports: [SearchesCards],
    providers: [
      { provide: ADMIN_STATISTICS_TEXT, useValue: defaultAdminStatisticsText },
      { provide: StatisticsService, useValue: { searches } },
    ],
  });
  const fixture = TestBed.createComponent(SearchesCards);
  fixture.componentRef.setInput('period', period);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return {
    el: fixture.nativeElement as HTMLElement,
    searches,
    fixture,
    settle,
  };
}

/** The card's only buttons: each list's "more". */
const moreButtons = (el: HTMLElement) => [
  ...el.querySelectorAll<HTMLButtonElement>('button'),
];

const listed = (list: Element) =>
  [...list.querySelectorAll(':scope > ul > li')].map((li) =>
    li.textContent?.replace(/\s+/g, ' ').trim(),
  );

describe('SearchesCards', () => {
  it('asks for the period it is given', async () => {
    const { searches } = await render(async () => report());

    expect(searches).toHaveBeenCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
      queries: RANKED_LISTED,
      empty: RANKED_LISTED,
    });
  });

  it('says how many searches ended on a suggestion', async () => {
    const { el } = await render(async () => report());

    expect(el.textContent).toContain(
      text.split.replace('{count}', '9').replace('{share}', '67'),
    );
  });

  it('offers no more than a list holds', async () => {
    const { el } = await render(async () => report());

    expect(moreButtons(el)).toHaveLength(0);
  });

  it('reads one list deeper on asking, the other as it was', async () => {
    const { el, searches, settle } = await render(async (query) =>
      report({
        queries: deep((query as { queries: number }).queries, 30),
      }),
    );

    const [more] = moreButtons(el);
    expect(more.textContent?.trim()).toBe(
      defaultAdminStatisticsText.more.replace(
        '{count}',
        String(30 - RANKED_LISTED),
      ),
    );
    more.click();
    await settle();

    expect(searches).toHaveBeenLastCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
      queries: RANKED_LISTED + RANKED_MORE,
      empty: RANKED_LISTED,
    });
    const [all] = el.querySelectorAll('app-ranked-list');
    expect(listed(all)).toHaveLength(30);
    expect(moreButtons(el)).toHaveLength(0);
  });

  it('reads a new period from the top again', async () => {
    const { el, fixture, searches, settle } = await render(async (query) =>
      report({
        queries: deep((query as { queries: number }).queries, 300),
      }),
    );
    moreButtons(el)[0].click();
    await settle();

    fixture.componentRef.setInput('period', {
      from: '2026-12-04',
      to: '2026-12-10',
    });
    await settle();

    expect(searches).toHaveBeenLastCalledWith({
      from: '2026-12-04',
      to: '2026-12-10',
      queries: RANKED_LISTED,
      empty: RANKED_LISTED,
    });
  });

  it('lists the queries and, apart from them, those that found nothing', async () => {
    const { el } = await render(async () => report());

    const [all, empty] = el.querySelectorAll('app-ranked-list');
    expect(listed(all)).toEqual(['espresso 7', 'esspreso 2']);
    expect(listed(empty)).toEqual(['esspreso 2']);
    expect(el.textContent).toContain(text.foundNothing);
  });

  it('says so when every search found something', async () => {
    const { el } = await render(async () =>
      report({ empty: { ranked: [], distinct: 0 } }),
    );

    expect(el.querySelectorAll('app-ranked-list')).toHaveLength(1);
    expect(el.textContent).toContain(text.allFound);
  });

  it('says so when nothing was searched', async () => {
    const { el } = await render(async () =>
      report({
        searches: 0,
        suggested: 0,
        queries: { ranked: [], distinct: 0 },
        empty: { ranked: [], distinct: 0 },
      }),
    );

    expect(el.querySelector('app-ranked-list')).toBeNull();
    expect(el.textContent).toContain(text.none);
  });

  it('says how long searches are kept when the period reaches further', async () => {
    const short = await render(async () => report());
    expect(short.el.textContent).not.toContain(
      text.kept.replace('{count}', '90'),
    );

    TestBed.resetTestingModule();
    const long = await render(async () => report(), {
      from: '2026-06-01',
      to: '2026-12-10',
    });
    expect(long.el.textContent).toContain(text.kept.replace('{count}', '90'));
  });

  it('says so when the searches could not be read', async () => {
    const { el } = await render(() => Promise.reject(new Error('down')));

    expect(el.textContent).toContain(defaultAdminStatisticsText.loadError);
  });
});
