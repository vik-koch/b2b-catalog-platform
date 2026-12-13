import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NARROW_SCREEN_QUERIES } from '../core/narrow-screen';
import { DataGrid } from './data-grid';
import { GridCardTemplate } from './grid-card-template';
import { GridColumn } from './grid-column';
import { GridRowTemplate } from './grid-row-template';
import { provideTestGridText, testGridText } from './grid-text.testing';
import { GRID_WIDTHS_KEY, GridWidths } from './grid-widths';

interface Row {
  id: string;
  name: string;
  status: string;
}

const rows: Row[] = [
  { id: '1', name: 'Alex', status: 'active' },
  { id: '2', name: 'Sam', status: 'pending' },
];

const columns: GridColumn[] = [
  { key: 'name', label: 'Name', sort: { asc: 'name', desc: 'name_desc' } },
  {
    key: 'status',
    label: 'All statuses',
    filter: {
      param: 'status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'active', label: 'Active' },
      ],
      value: '',
      label: 'Filter by status',
    },
  },
  // Not negotiable: two glyphs need what they need.
  { key: 'actions', srLabel: 'Actions', fixedWidth: 96 },
];

@Component({
  imports: [DataGrid, GridRowTemplate, GridCardTemplate],
  template: `
    <ui-data-grid
      gridId="test"
      [columns]="columns"
      [rows]="rows()"
      [trackBy]="byId"
      [sort]="null"
      [total]="total()"
      [filtered]="filtered()"
      [rowError]="rowError()"
      countLabel="Rows: {count}"
      emptyMessage="Nothing here"
    >
      <ng-template uiGridRow [of]="rows()" let-row>
        <td class="name-cell">{{ row.name }}</td>
        <td>{{ row.status }}</td>
        <td><button type="button">edit</button></td>
      </ng-template>
      <ng-template uiGridCard [of]="rows()" let-row>
        <span class="card-row">{{ row.name }} — {{ row.status }}</span>
      </ng-template>
    </ui-data-grid>
  `,
})
class Host {
  readonly columns = columns;
  readonly rows = signal<Row[]>(rows);
  readonly total = signal<number | null>(null);
  readonly filtered = signal(false);
  readonly rowError = signal<(row: Row) => string | null>(() => null);
  readonly byId = (row: Row): string => row.id;
}

/** The real one, captured at load, before any test replaces it. */
const realMatchMedia = window.matchMedia;

// Restored after each test by one hook registered at collection time. A hook
// per test would capture the previous test's stub, which would then outlive
// the file and answer other specs' queries: a leak that fails only in CI.
afterEach(() => {
  window.matchMedia = realMatchMedia;
});

/** A window of the given shape, for the component's two markups. Only the
 * breakpoint queries are answered; any other goes to the real one. */
const BREAKPOINT_QUERIES: readonly string[] = Object.values(
  NARROW_SCREEN_QUERIES,
);

function screen(narrow: boolean): void {
  window.matchMedia = ((query: string) =>
    BREAKPOINT_QUERIES.includes(query)
      ? ({
          matches: narrow,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        } as unknown as MediaQueryList)
      : realMatchMedia.call(window, query)) as typeof window.matchMedia;
}

function render(stored?: GridWidths) {
  localStorage.clear();
  if (stored) {
    localStorage.setItem(
      GRID_WIDTHS_KEY,
      JSON.stringify({ v: 1, grids: { test: stored } }),
    );
  }

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [...provideTestGridText(), provideRouter([])],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

afterEach(() => localStorage.clear());

describe('DataGrid on a desktop (FR-ADM-05)', () => {
  beforeEach(() => screen(false));

  it('draws a table with one heading per declared column', () => {
    const { el } = render();

    const headings = el.querySelectorAll('thead th');
    expect(headings.length).toBe(columns.length);
    // The sortable column is a button; the filtered one is its own select, and
    // the option in effect is what names the column.
    expect(headings[0].querySelector('button')?.textContent).toContain('Name');
    expect(headings[1].querySelector('select')).not.toBeNull();
  });

  // The hidden contract of a row template: its cells are written by the page,
  // so nothing but a test holds them to the columns declared beside them.
  it('renders one cell per column for every row', () => {
    const { el } = render();

    const bodyRows = el.querySelectorAll('tbody tr');
    expect(bodyRows.length).toBe(rows.length);
    for (const row of bodyRows) {
      expect(row.querySelectorAll('td').length).toBe(columns.length);
    }
    expect(el.querySelector('.name-cell')?.textContent).toContain('Alex');
  });

  it('says under a row what went wrong with it, across every column', () => {
    const { fixture, el } = render();
    fixture.componentInstance.rowError.set((row) =>
      row.id === '1' ? 'Could not save' : null,
    );
    fixture.detectChanges();

    const bodyRows = el.querySelectorAll('tbody tr');
    expect(bodyRows.length).toBe(rows.length + 1);
    const note = bodyRows[1].querySelector('td');
    expect(note?.getAttribute('colspan')).toBe(String(columns.length));
    expect(note?.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not save',
    );
    expect(bodyRows[2].textContent).toContain('Sam');
  });

  // Nothing measured yet (a test DOM lays nothing out), so the browser still
  // owns the widths and there is no boundary to drag.
  it('leaves the columns to the browser until they have been measured', () => {
    const { el } = render();

    expect(el.querySelector('colgroup')).toBeNull();
    expect(el.querySelector('table')?.classList).toContain('table-auto');
    expect(el.querySelectorAll('[role="separator"]').length).toBe(0);
  });

  it('applies the widths an admin dragged, and offers a way back', () => {
    // Only the negotiable columns are stored: the fixed one is not a share.
    const { el } = render({ name: 0.7, status: 0.3 });

    const cols = el.querySelectorAll<HTMLElement>('colgroup col');
    expect(cols.length).toBe(columns.length);
    expect(cols[0].style.width).toBe('70%');
    // The fixed column asks for its pixels; the other two divide what is left.
    expect(cols[2].style.width).toBe('96px');
    expect(el.querySelector('table')?.classList).toContain('table-fixed');
    // One boundary: the last column owns none, and a fixed column has no share
    // to trade with the one before it.
    expect(el.querySelectorAll('[role="separator"]').length).toBe(1);
    // A focusable separator states where it stands: the column before it.
    expect(
      el.querySelector('[role="separator"]')?.getAttribute('aria-valuenow'),
    ).toBe('70');
    expect(el.textContent).toContain(testGridText.resetWidths);
  });

  it('offers no reset where the widths are the measured ones', () => {
    const { el } = render();

    expect(el.textContent).not.toContain(testGridText.resetWidths);
  });

  // An unpaged list holds exactly what it shows; a paged one says how many
  // there are across every page, which is the number a filter is judged by.
  it('counts the rows, or the total a paged list names', () => {
    const { fixture, el } = render();
    expect(el.textContent).toContain('Rows: 2');

    fixture.componentInstance.total.set(140);
    fixture.detectChanges();
    expect(el.textContent).toContain('Rows: 140');
  });

  it('says which of the two nothings an empty grid is', () => {
    const { fixture, el } = render();
    fixture.componentInstance.rows.set([]);
    fixture.detectChanges();

    // The table stays: its headings carry the filter that emptied it.
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.textContent).toContain('Nothing here');
    // The empty message already says it; "0 rows" beside it says it twice.
    expect(el.textContent).not.toContain('Rows:');
  });

  it('counts a narrowed list down to none, beside what narrowed it', () => {
    const { fixture, el } = render();
    fixture.componentInstance.rows.set([]);
    fixture.componentInstance.filtered.set(true);
    fixture.detectChanges();

    expect(el.textContent).toContain('Rows: 0');
  });
});

describe('DataGrid on a phone', () => {
  beforeEach(() => screen(true));

  it('draws the records as a list, not as a table', () => {
    const { el } = render();

    expect(el.querySelector('table')).toBeNull();
    const items = el.querySelectorAll('li');
    expect(items.length).toBe(rows.length);
    expect(items[0].textContent).toContain('Alex — active');
    expect(el.textContent).toContain('Rows: 2');
  });

  it('says in the card what went wrong with its record', () => {
    const { fixture, el } = render();
    fixture.componentInstance.rowError.set((row) =>
      row.id === '2' ? 'Could not save' : null,
    );
    fixture.detectChanges();

    const items = el.querySelectorAll('li');
    expect(items[0].querySelector('[role="alert"]')).toBeNull();
    expect(items[1].querySelector('[role="alert"]')?.textContent).toContain(
      'Could not save',
    );
  });

  // The filters live in the column headings, and there are none here: without
  // this the phone could not narrow the list at all.
  it('carries the filters and the sort the headings would have held', () => {
    const { el } = render();

    expect(el.textContent).toContain(testGridText.filters);
    expect(el.textContent).toContain(testGridText.sort);
    // Both the sortable column and the filtered one, in one disclosure.
    const selects = el.querySelectorAll('select');
    expect(selects.length).toBe(2);
    expect(selects[0].textContent).toContain('Name');
    expect(selects[1].textContent).toContain('Active');
  });
});
