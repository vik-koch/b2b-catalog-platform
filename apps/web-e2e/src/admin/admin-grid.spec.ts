import { expect, Page, test } from '@playwright/test';

import { localtestEnv } from '../support/localtest';

const env = localtestEnv();
const ADMIN_EMAIL = env['ADMIN_EMAIL'];
const ADMIN_PASSWORD = env['ADMIN_PASSWORD'];

/*
 * The admin grids (FR-ADM-05) in a browser, for what jsdom cannot: columns
 * measured from layout, boundaries dragged with a pointer. Saves nothing but a
 * column width.
 */

async function logIn(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ADMIN_EMAIL);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** The rendered width of each column, which is what a `<colgroup>` decides. */
async function columnWidths(page: Page): Promise<number[]> {
  return page
    .locator('thead th')
    .evaluateAll((cells) =>
      cells.map((cell) => Math.round(cell.getBoundingClientRect().width)),
    );
}

test.describe('admin grids on a desktop', () => {
  test.skip(
    ({ isMobile }) => !!isMobile,
    'a phone gets the list of records, which has no columns to measure',
  );

  test('measures the columns from their content, then holds them still', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/orders');
    await expect(page.locator('tbody tr').first()).toBeVisible();

    // Frozen after the first laid-out render: the widths come from the content,
    // and from then on the table is fixed so paging cannot move them.
    await expect(page.locator('colgroup col').first()).toBeAttached();
    const table = page.locator('table');
    await expect(table).toHaveClass(/table-fixed/);

    const before = await columnWidths(page);
    // Narrowing the list swaps every row underneath the same columns.
    await page.getByLabel('Filter by status').selectOption('requested');
    await expect(page).toHaveURL(/status=requested/);
    expect(await columnWidths(page)).toEqual(before);
  });

  test('drags a boundary, and remembers where it was left', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/orders');
    await expect(page.locator('tbody tr').first()).toBeVisible();

    const before = await columnWidths(page);
    const widthBefore = await tableWidth(page);
    // The widest column, and the boundary on its right. A boundary only moves
    // as far as the yielding column is above its minimum, measured from
    // content, so which has room is asked.
    const dragged = before
      .slice(0, -1)
      .reduce(
        (widest, width, index) => (width > before[widest] ? index : widest),
        0,
      );
    const handle = page.locator('thead th [role="separator"]').nth(dragged);
    const box = await handle.boundingBox();
    if (!box) throw new Error('the widest column has no boundary to drag');

    // Leftwards: the widest column is the one with slack to give.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2, {
      steps: 10,
    });
    await page.mouse.up();

    const after = await columnWidths(page);
    // What that column gives up, its neighbour gains: the table is still as
    // wide as it was, so nothing else on the row moved.
    //
    // The table's own width, not the sum of the columns': each column width is
    // rounded before it is added up, so the total drifts by a pixel per column
    // for reasons that have nothing to do with the drag.
    expect(after[dragged]).toBeLessThan(before[dragged] - 40);
    expect(after[dragged + 1]).toBeGreaterThan(before[dragged + 1] + 40);
    expect(await tableWidth(page)).toBeCloseTo(widthBefore, 0);

    // Kept across a reload, per grid and per admin.
    await page.reload();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    expect((await columnWidths(page))[dragged]).toBeCloseTo(after[dragged], 0);

    // And thrown away again on request, which measures the content afresh.
    await page.getByRole('button', { name: 'Reset column widths' }).click();
    await expect
      .poll(async () => (await columnWidths(page))[dragged])
      .toBeCloseTo(before[dragged], 0);
  });

  // A photo and a row of buttons need what they need; a share of the table is
  // the wrong way to describe either, and the share would change with the
  // window.
  test('holds the fixed columns to their pixels at any width', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/products');
    await expect(page.locator('tbody tr').first()).toBeVisible();

    const wide = await columnWidths(page);
    // Still a table: this grid gives up on columns at `lg` (65.75rem), a whole
    // breakpoint before the others, since the stock column made it seven wide.
    await page.setViewportSize({ width: 1100, height: 900 });
    await expect.poll(async () => (await columnWidths(page))[0]).toBe(wide[0]);

    const narrow = await columnWidths(page);
    // The thumbnail and the actions kept their pixels; the columns between them
    // gave up the difference.
    expect(narrow[0]).toBe(wide[0]);
    expect(narrow.at(-1)).toBe(wide.at(-1));
    expect(sum(narrow)).toBeLessThan(sum(wide));

    // No fixed column owns a boundary: one per pair of flexible neighbours,
    // six between thumbnail and actions.
    const handles = page.locator('thead th [role="separator"]');
    await expect(handles).toHaveCount(5);
  });
});

/** The product grid's stock column (FR-ADM-05, FR-STOCK-02): the count in a
 * state badge, the heading a filter. `nordic-pull` is seeded empty. */
test.describe('the product grid stock column', () => {
  test.skip(
    ({ isMobile }) => !!isMobile,
    'a phone gets the records, whose own case is below',
  );

  test('shows the figure and narrows by the state behind it', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/products');

    const row = (name: string) =>
      page.locator('tbody tr').filter({ hasText: name });
    await expect(row('Nordic Pull').first()).toBeVisible();

    await page.getByLabel('Filter by stock').selectOption('out');
    await expect(page).toHaveURL(/availability=out/);

    // The count and its unit, not the state word: an empty shelf reads 0 pcs,
    // in the grey badge, and the state is what a screen reader is told.
    const empty = row('Nordic Pull').first();
    await expect(empty).toBeVisible();
    await expect(empty.getByLabel('In stock: 0 pcs — Out of stock')).toHaveText(
      '0 pcs',
    );

    // And the other two states exclude it, so the filter is the stored state
    // rather than a text match.
    await page.getByLabel('Filter by stock').selectOption('in');
    await expect(page).toHaveURL(/availability=in/);
    await expect(row('Nordic Pull')).toHaveCount(0);
    await expect(page.locator('tbody tr').first()).toBeVisible();
  });
});

/** A row action the server fails (deferred fix #1): the grid says so under the
 * row it belongs to, and the request is answered here, so nothing changes. */
test.describe('the product grid row actions', () => {
  test('says under the row when publishing it failed', async ({ page }) => {
    await logIn(page);
    await page.route('**/admin/catalog/products/*/published', (route) =>
      route.fulfill({ status: 500, body: '{}' }),
    );
    await page.goto('/admin/products?state=unpublished');

    const record = page.locator('tbody tr, li').filter({
      has: page.getByRole('button', { name: 'Publish' }),
    });
    await expect(record.first()).toBeVisible();
    await record.first().getByRole('button', { name: 'Publish' }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'This change could not be saved. Please try again.',
    );
  });
});

/** Widths frozen while the category names were still on their way would be
 * cut to a blank column. */
test.describe('the product grid widths', () => {
  test.skip(
    ({ isMobile }) => !!isMobile,
    'a phone gets the list of records, which has no columns to measure',
  );

  test('waits for the category names before measuring', async ({ page }) => {
    await logIn(page);
    await page.goto('/admin/products');
    await expect(page.locator('colgroup col').first()).toBeAttached();
    const prompt = await columnWidths(page);

    let release: (() => void) | undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/admin/catalog/categories', async (route) => {
      await held;
      await route.continue();
    });
    await page.reload();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    // Rows are drawn and the names are not: nothing is frozen yet.
    await expect(page.locator('colgroup')).toHaveCount(0);

    release?.();
    await expect(page.locator('colgroup col').first()).toBeAttached();
    expect(await columnWidths(page)).toEqual(prompt);
  });
});

test.describe('admin grids on a phone', () => {
  // Also under the desktop project, at a phone's width: the shape is chosen by
  // how wide the window is, and nothing here needs a touch screen.
  test.use({ viewport: { width: 390, height: 780 } });

  test('reads the orders as records, and can still narrow them', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/orders');

    // No table to scan across: one record per line, read downwards.
    await expect(page.locator('ui-data-grid table')).toHaveCount(0);
    await expect(page.locator('ui-data-grid li').first()).toBeVisible();

    // Without column headings, one disclosure carries all filters, opened in
    // place, not over the rows.
    // By what it opens, not by its name: the name gains the count of filters
    // in effect, and "Filters" alone also matches "Clear filters" beside it.
    const filters = page.locator('button[aria-controls="grid-filters-panel"]');
    await filters.click();
    await page.getByLabel('Filter by status').selectOption('requested');
    await expect(page).toHaveURL(/status=requested/);
    await expect(filters).toContainText('1');
  });

  test('carries the stock figure on a product record, and can narrow by it', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/products?availability=out');

    await expect(page.locator('ui-data-grid table')).toHaveCount(0);
    const record = page
      .locator('ui-data-grid li')
      .filter({ hasText: 'Nordic Pull' })
      .first();
    await expect(record).toBeVisible();
    await expect(
      record.getByLabel('In stock: 0 pcs — Out of stock'),
    ).toHaveText('0 pcs');

    // The column heading a desktop filters from is in the sheet here, and the
    // filter already in effect is counted on the disclosure.
    const filters = page.locator('button[aria-controls="grid-filters-panel"]');
    await expect(filters).toContainText('1');
    await filters.click();
    await page.getByLabel('Filter by stock').selectOption('');
    await expect(page).not.toHaveURL(/availability=/);
  });
});

/** The whole table, measured once; the drag test says why the columns do not
 * sum to it. */
async function tableWidth(page: Page): Promise<number> {
  return page
    .locator('table')
    .evaluate((table) => table.getBoundingClientRect().width);
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
