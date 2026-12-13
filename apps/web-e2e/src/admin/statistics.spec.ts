import { expect, Page, test } from '@playwright/test';

import { localtestEnv } from '../support/localtest';

const env = localtestEnv();
const ADMIN_EMAIL = env['ADMIN_EMAIL'];
const ADMIN_PASSWORD = env['ADMIN_PASSWORD'];

/** A query no seeded product matches, so it lands among those that found
 * nothing. */
const UNMATCHED_QUERY = 'zebrafinch';

/*
 * The shop's statistics (FR-ADM-24) in a browser: the three views, the period
 * kept across them, and a visitor's search reaching the admin's list. The
 * counts themselves are api-e2e's.
 */

async function logIn(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ADMIN_EMAIL);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

const views = (page: Page) =>
  page.getByRole('navigation', { name: 'Statistics views' });

test.describe('statistics', () => {
  test('switches between the views and keeps the period picked', async ({
    page,
  }) => {
    await logIn(page);
    await page.goto('/admin/statistics');

    // The overview first: the shop's own figures, then what was opened.
    await expect(
      views(page).getByRole('link', { name: 'Overview' }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { name: 'The shop’s own figures' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'What visitors look at' }),
    ).toBeVisible();

    const period = page.getByLabel('Period');
    await period.selectOption({ label: 'Last 7 days' });

    await expect(page).toHaveURL(/\?period=days-7$/);

    await views(page).getByRole('link', { name: 'Visits' }).click();
    await expect(page).toHaveURL(/\?period=days-7&view=arrivals$/);
    await expect(
      page.getByRole('heading', { name: 'Where visits come from' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: 'Counting map listings and advertisements',
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'The shop’s own figures' }),
    ).toHaveCount(0);
    await expect(period).toHaveValue('days-7');

    await views(page).getByRole('link', { name: 'Searches' }).click();
    await expect(page).toHaveURL(/\?period=days-7&view=searches$/);
    await expect(
      page.getByRole('heading', { name: 'What visitors search for' }),
    ).toBeVisible();

    // The view and the period are in the address, so a step back returns
    // to them, and so does a reload.
    await page.goBack();
    await expect(
      views(page).getByRole('link', { name: 'Visits' }),
    ).toHaveAttribute('aria-current', 'page');
    await page.reload();
    await expect(period).toHaveValue('days-7');
  });

  test('lists a visitor’s search that found nothing', async ({
    page,
    browser,
  }) => {
    // A visitor of their own: the admin's session is never counted. Named as
    // a person's browser, as a headless one is left out like a crawler.
    const visitor = await browser.newPage({
      userAgent:
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    });
    const reported = visitor.waitForResponse(
      (response) =>
        response.url().endsWith('/statistics/search') && response.ok(),
    );
    await visitor.goto(`/search?q=${UNMATCHED_QUERY}`);
    await reported;
    await visitor.close();

    await logIn(page);
    await page.goto('/admin/statistics?view=searches');

    const foundNothing = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Found nothing' }) });
    await expect(foundNothing.getByText(UNMATCHED_QUERY)).toBeVisible();
  });
});
