import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  InterestReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import {
  RANKED_LISTED,
  RANKED_MORE,
} from '@b2b-catalog-platform/shared/core/statistics';

import { InterestCards } from './interest-cards';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { defaultAdminStatisticsText } from './statistics-text.fixture';
import { StatisticsService } from './statistics.service';

const text = defaultAdminStatisticsText.interest;
const ordered = (count: number) =>
  text.ordered.replace('{count}', String(count));

const report = (over: Partial<InterestReport> = {}): InterestReport => ({
  productOpenings: 12,
  categoryOpenings: 5,
  products: {
    ranked: [
      { slug: 'hafen-espresso', name: 'Hafen Espresso', count: 9, ordered: 2 },
      { slug: 'espresso-dolce', name: 'Espresso Dolce', count: 3, ordered: 0 },
    ],
    distinct: 2,
  },
  categories: {
    ranked: [
      { slug: 'coffee-beans', name: 'Coffee Beans', count: 5, ordered: 4 },
    ],
    distinct: 1,
  },
  ...over,
});

async function render(
  answer: (query: object) => Promise<InterestReport>,
  period: StatisticsPeriod = { from: '2026-11-13', to: '2026-12-10' },
) {
  const interest = vi.fn(answer);
  TestBed.configureTestingModule({
    imports: [InterestCards],
    providers: [
      provideRouter([]),
      { provide: ADMIN_STATISTICS_TEXT, useValue: defaultAdminStatisticsText },
      { provide: StatisticsService, useValue: { interest } },
    ],
  });
  const fixture = TestBed.createComponent(InterestCards);
  fixture.componentRef.setInput('period', period);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  await settle();
  return { el: fixture.nativeElement as HTMLElement, interest, settle };
}

const listed = (list: Element) =>
  [...list.querySelectorAll(':scope > ul > li')].map((li) =>
    li.textContent?.replace(/\s+/g, ' ').trim(),
  );

describe('InterestCards', () => {
  it('asks for the period it is given', async () => {
    const { interest } = await render(async () => report());

    expect(interest).toHaveBeenCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
      products: RANKED_LISTED,
      categories: RANKED_LISTED,
    });
  });

  it('lists the pages opened most, each beside its orders', async () => {
    const { el } = await render(async () => report());

    expect(el.textContent).toContain(
      text.total.replace('{products}', '12').replace('{categories}', '5'),
    );
    // The fact sits on its own line, so no space joins it to the count.
    const [products, categories] = el.querySelectorAll('app-ranked-list');
    expect(listed(products)).toEqual([
      `Hafen Espresso 9${ordered(2)}`,
      `Espresso Dolce 3${ordered(0)}`,
    ]);
    expect(listed(categories)).toEqual([`Coffee Beans 5${ordered(4)}`]);
  });

  it('links each line to its page on the storefront', async () => {
    const { el } = await render(async () => report());

    const [products, categories] = el.querySelectorAll('app-ranked-list');
    const hrefs = (list: Element) =>
      [...list.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs(products)).toEqual([
      '/product/hafen-espresso',
      '/product/espresso-dolce',
    ]);
    expect(hrefs(categories)).toEqual(['/catalog/coffee-beans']);
  });

  it('says so where one list is empty and the other is not', async () => {
    const { el } = await render(async () =>
      report({ categoryOpenings: 0, categories: { ranked: [], distinct: 0 } }),
    );

    expect(el.querySelectorAll('app-ranked-list')).toHaveLength(1);
    expect(el.textContent).toContain(text.noCategories);
  });

  it('says so when nothing was opened', async () => {
    const { el } = await render(async () =>
      report({
        productOpenings: 0,
        categoryOpenings: 0,
        products: { ranked: [], distinct: 0 },
        categories: { ranked: [], distinct: 0 },
      }),
    );

    expect(el.querySelector('app-ranked-card')).toBeNull();
    expect(el.textContent).toContain(text.none);
  });

  it('reads the products deeper on asking, the categories as they were', async () => {
    const products = (depth: number) => ({
      ranked: Array.from({ length: Math.min(depth, 40) }, (_, i) => ({
        slug: `product-${i}`,
        name: `Product ${i}`,
        count: 40 - i,
        ordered: 0,
      })),
      distinct: 40,
    });
    const { el, interest, settle } = await render(async (query) =>
      report({ products: products((query as { products: number }).products) }),
    );

    el.querySelector('button')?.click();
    await settle();

    expect(interest).toHaveBeenLastCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
      products: RANKED_LISTED + RANKED_MORE,
      categories: RANKED_LISTED,
    });
    expect(listed(el.querySelector('app-ranked-list') as Element)).toHaveLength(
      40,
    );
  });

  it('says so when the figures could not be read', async () => {
    const { el } = await render(() => Promise.reject(new Error('down')));

    expect(el.textContent).toContain(defaultAdminStatisticsText.loadError);
  });
});
