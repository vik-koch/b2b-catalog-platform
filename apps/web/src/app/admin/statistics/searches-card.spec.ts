import { TestBed } from '@angular/core/testing';

import {
  SearchesReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';

import { SearchesCard } from './searches-card';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { defaultAdminStatisticsText } from './statistics-text.fixture';
import { StatisticsService } from './statistics.service';

const text = defaultAdminStatisticsText.searches;

const report = (over: Partial<SearchesReport> = {}): SearchesReport => ({
  keptDays: 90,
  queries: [
    { query: 'espresso', count: 7 },
    { query: 'esspreso', count: 2 },
  ],
  empty: [{ query: 'esspreso', count: 2 }],
  ...over,
});

async function render(
  answer: () => Promise<SearchesReport>,
  period: StatisticsPeriod = { from: '2026-11-13', to: '2026-12-10' },
) {
  const searches = vi.fn(answer);
  TestBed.configureTestingModule({
    imports: [SearchesCard],
    providers: [
      { provide: ADMIN_STATISTICS_TEXT, useValue: defaultAdminStatisticsText },
      { provide: StatisticsService, useValue: { searches } },
    ],
  });
  const fixture = TestBed.createComponent(SearchesCard);
  fixture.componentRef.setInput('period', period);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, searches };
}

const listed = (list: Element) =>
  [...list.querySelectorAll(':scope > ul > li')].map((li) =>
    li.textContent?.replace(/\s+/g, ' ').trim(),
  );

describe('SearchesCard', () => {
  it('asks for the period it is given', async () => {
    const { searches } = await render(async () => report());

    expect(searches).toHaveBeenCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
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
    const { el } = await render(async () => report({ empty: [] }));

    expect(el.querySelectorAll('app-ranked-list')).toHaveLength(1);
    expect(el.textContent).toContain(text.allFound);
  });

  it('says so when nothing was searched', async () => {
    const { el } = await render(async () => report({ queries: [], empty: [] }));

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
