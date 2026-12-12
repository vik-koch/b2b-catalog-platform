import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { ProductListItem } from '@b2b-catalog-platform/shared/core/catalog';
import { Facet } from '@b2b-catalog-platform/shared/storefront/catalog';

import { provideFakeProductCart } from '../../../core/catalog/buying/product-cart.fixture';
import { productListItem } from '../../../core/catalog/product.fixture';
import { SearchCounter } from '../../../core/catalog/search-counter';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { defaultStorefrontCatalogText } from '../catalog-text.fixture';
import { CatalogSearchService } from './catalog-search.service';
import { SearchResults } from './search-results';

const item = (slug: string, name: string): ProductListItem =>
  productListItem({ slug, name });

type SearchResponse = {
  items: ProductListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  facets: Facet[];
};

const page = (items: ProductListItem[], totalPages = 1): SearchResponse => ({
  items,
  pagination: { page: 1, pageSize: 24, total: items.length, totalPages },
  facets: [],
});

interface SortOptions {
  /** The raw `sort` query parameter, as the router would bind it. */
  sort?: string;
  /** Records what the component actually asked the API to sort by. */
  spy?: (sort: string) => void;
  /** The raw `attr` query parameter, as the router would bind it. */
  attr?: string | string[];
  /** Records the selection the component actually sent on. */
  attrSpy?: (attr: string[]) => void;
  /** The raw `page` query parameter. */
  pageParam?: string;
}

const searched = vi.fn();

async function render(
  query: string,
  response: SearchResponse,
  { sort, spy, attr, attrSpy, pageParam }: SortOptions = {},
) {
  searched.mockClear();
  TestBed.configureTestingModule({
    imports: [SearchResults],
    providers: [
      provideFakeProductCart(),
      { provide: SearchCounter, useValue: { searched } },
      provideUiText(),
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      // From the committed demo config, not a literal: a hand-built one
      // silently drops whatever the schema grew since, and a missing flag
      // reads as "off".
      { provide: DEPLOYMENT_CONFIG, useValue: defaultDeploymentConfig },
      {
        provide: CatalogSearchService,
        useValue: {
          searchProducts: async (
            _q: string,
            _page: number,
            s: string,
            a: string[],
          ) => {
            spy?.(s);
            attrSpy?.(a);
            return response;
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(SearchResults);
  fixture.componentRef.setInput('q', query);
  if (sort !== undefined) fixture.componentRef.setInput('sort', sort);
  if (attr !== undefined) fixture.componentRef.setInput('attr', attr);
  if (pageParam !== undefined) fixture.componentRef.setInput('page', pageParam);
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SearchResults', () => {
  describe('reporting the search (FR-ADM-24)', () => {
    it('reports the query and how many it found', async () => {
      await render('espresso', page([item('a', 'A'), item('b', 'B')]));

      expect(searched).toHaveBeenCalledExactlyOnceWith(
        'espresso',
        2,
        'results',
      );
    });

    it('reports a search that found nothing', async () => {
      await render('zzzz', page([]));

      expect(searched).toHaveBeenCalledExactlyOnceWith('zzzz', 0, 'results');
    });

    it('reports nothing for a later page or a filtered one', async () => {
      await render('espresso', page([item('a', 'A')], 2), { pageParam: '2' });
      expect(searched).not.toHaveBeenCalled();

      TestBed.resetTestingModule();
      await render('espresso', page([]), { attr: 'grind:fine' });
      expect(searched).not.toHaveBeenCalled();
    });

    it('reports nothing without a query', async () => {
      await render('', page([]));

      expect(searched).not.toHaveBeenCalled();
    });
  });

  it('lists matches in the order the API returned them (FR-SEARCH-03)', async () => {
    const el = await render(
      'espresso',
      page([
        item('hafen-espresso', 'Hafen Espresso'),
        item('espresso-dolce', 'Espresso Dolce'),
      ]),
    );

    // Relevance order is the server's; the page must not re-sort it.
    expect(
      [...el.querySelectorAll('h2')].map((h) => h.textContent?.trim()),
    ).toEqual(['Hafen Espresso', 'Espresso Dolce']);
  });

  it('shows the query back to the visitor', async () => {
    const el = await render('espresso', page([item('a', 'A')]));

    expect(el.querySelector('h1')?.textContent).toContain('espresso');
  });

  it('explains a miss instead of showing an empty grid', async () => {
    const el = await render('zzzz', page([]));

    expect(el.textContent).toContain('zzzz');
    expect(el.querySelector('ul')).toBeNull();
    // A dead end needs a way onward, not just an apology.
    expect(el.querySelector('a[href="/catalog"]')).not.toBeNull();
  });

  it('prompts rather than reporting a miss when there is no query at all', async () => {
    const el = await render('', page([]));

    expect(el.textContent).toContain(
      defaultStorefrontCatalogText.search.emptyQuery,
    );
  });

  it('keeps itself out of the index (NFR-SEO-04)', async () => {
    await render('espresso', page([item('a', 'A')]));

    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe(
      'noindex',
    );
  });

  it('carries the query into the pagination links', async () => {
    const el = await render('espresso', page([item('a', 'A')], 3));

    const next = [...el.querySelectorAll('a')].find((a) =>
      a.textContent?.includes(defaultSharedText.pagination.next),
    );
    expect(next?.getAttribute('href')).toContain('q=espresso');
    expect(next?.getAttribute('href')).toContain('page=2');
  });

  describe('sorting (FR-SEARCH-04)', () => {
    it('asks the API for the sort in the URL', async () => {
      const asked: string[] = [];
      const el = await render('espresso', page([item('a', 'A')]), {
        sort: 'price_desc',
        spy: (sort) => asked.push(sort),
      });

      expect(asked).toEqual(['price_desc']);
      expect(el.querySelector('select')?.value).toBe('price_desc');
    });

    it('falls back to relevance rather than forwarding an unknown key', async () => {
      const asked: string[] = [];
      await render('espresso', page([item('a', 'A')]), {
        sort: 'cheapest',
        spy: (sort) => asked.push(sort),
      });

      expect(asked).toEqual(['relevance']);
    });

    it('carries a non-default sort into the pagination links', async () => {
      const el = await render('espresso', page([item('a', 'A')], 3), {
        sort: 'price',
      });

      const next = [...el.querySelectorAll('a')].find((a) =>
        a.textContent?.includes(defaultSharedText.pagination.next),
      );
      expect(next?.getAttribute('href')).toContain('sort=price');
    });

    it('leaves the default sort out of the pagination links', async () => {
      const el = await render('espresso', page([item('a', 'A')], 3));

      const next = [...el.querySelectorAll('a')].find((a) =>
        a.textContent?.includes(defaultSharedText.pagination.next),
      );
      expect(next?.getAttribute('href')).not.toContain('sort=');
    });

    it('offers no sort control when nothing matched', async () => {
      const el = await render('zzzz', page([]));

      expect(el.querySelector('select')).toBeNull();
    });
  });

  describe('attribute filters (FR-ATTR-04…07)', () => {
    const facet: Facet = {
      slug: 'grind',
      name: 'Grind',
      type: 'text',
      unit: null,
      values: [{ value: 'fine', count: 1, selected: true }],
    };

    const filtered = (
      items: ProductListItem[],
      totalPages = 1,
    ): SearchResponse => ({
      ...page(items, totalPages),
      facets: [facet],
    });

    it('sends the selection on, normalized, and renders the panel', async () => {
      let sent: string[] = [];
      const el = await render('espresso', filtered([item('a', 'A')]), {
        attr: ['grind:fine', 'grind:fine', 'broken'],
        attrSpy: (a) => (sent = a),
      });

      expect(sent).toEqual(['grind:fine']);
      expect(el.textContent).toContain(
        defaultStorefrontCatalogText.listing.filters.title,
      );
    });

    it('carries the selection through the pagination links', async () => {
      const el = await render('espresso', filtered([item('a', 'A')], 3), {
        attr: 'grind:fine',
      });

      const next = [...el.querySelectorAll('a')].find((a) =>
        a.textContent?.includes(defaultSharedText.pagination.next),
      );
      expect(next?.getAttribute('href')).toContain('attr=grind:fine');
    });

    it('keeps the panel on screen when the selection matches nothing', async () => {
      const el = await render('espresso', filtered([]), { attr: 'grind:fine' });

      expect(el.textContent).toContain(
        defaultStorefrontCatalogText.listing.filters.noMatches,
      );
      expect(el.textContent).not.toContain(
        defaultStorefrontCatalogText.search.noResultsHint,
      );
      expect(el.querySelector('input[type="checkbox"]')).not.toBeNull();
    });
  });
});

describe('SearchResults layout', () => {
  beforeEach(() => {
    document.cookie = 'product_layout=;path=/;max-age=0';
  });

  // Cards and lines are different markup, not one set of elements styled two
  // ways, so the choice has to reach the listing itself.
  it('draws lines instead of cards once the visitor asks for them', async () => {
    const el = await render('espresso', page([item('a', 'A')]));
    expect(el.querySelector('app-product-tile')).not.toBeNull();

    // As the service writes it, and as the next page load would find it.
    document.cookie = 'product_layout=list;path=/';
    TestBed.resetTestingModule();
    const listed = await render('espresso', page([item('a', 'A')]));

    expect(listed.querySelector('app-product-row')).not.toBeNull();
    expect(listed.querySelector('app-product-tile')).toBeNull();
  });
});
