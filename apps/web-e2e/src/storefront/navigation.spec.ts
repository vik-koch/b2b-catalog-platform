import { expect, test } from '@playwright/test';

import { pageSeed } from '@b2b-catalog-platform/seed';

import { fixtureSeed } from '../support/seed-fixture';

const aboutPageSeed = pageSeed(fixtureSeed, 'about');
const imprintPageSeed = pageSeed(fixtureSeed, 'imprint');
const privacyPageSeed = pageSeed(fixtureSeed, 'privacy');
const withdrawalPageSeed = pageSeed(fixtureSeed, 'withdrawal');

// Exactly one utility nav is visible at a time: the header's top bar (sm+) or
// the bottom bar's "More" panel once opened.
const visibleUtilityNav = 'nav[aria-label="Utility"]:visible';

/* The suite runs these specs in a mobile project and a desktop one, so the
   viewport branches below are the subject rather than an accident: the nav is
   a different control on each, and asserting it is closed after a tap only
   means anything where a panel opens. */
/* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect */

test('navigates from home to the about page via the utility nav', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');

  if (isMobile) {
    const toggle = page.getByRole('button', { name: 'More' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  }

  await page
    .locator(visibleUtilityNav)
    .getByRole('link', { name: 'About us' })
    .click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('h1')).toHaveText(aboutPageSeed.title);

  if (isMobile) {
    // The panel closes after navigating.
    await expect(page.locator(visibleUtilityNav)).toHaveCount(0);
  }
});

test('reaches the legal pages from the footer', async ({ page }) => {
  await page.goto('/');

  await page
    .getByRole('navigation', { name: 'Legal' })
    .getByRole('link', { name: 'Privacy' })
    .click();

  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator('h1')).toHaveText(privacyPageSeed.title);
});

// FR-NAV-09: every way to reach the shop, then the contact form.
test("lists the shop's contact in the footer", async ({ page }) => {
  await page.goto('/');

  const contact = page.getByRole('region', { name: 'Contact' });
  await expect(contact.getByRole('link')).toHaveCount(3);
  await expect(
    contact.getByRole('link', { name: '+49 40 1234567' }),
  ).toHaveAttribute('href', 'tel:+49401234567');

  await contact.getByRole('link', { name: 'Get in touch' }).click();
  await expect(page).toHaveURL(/\/inquiry$/);
});

// Client-side navigation between two DB-backed :slug pages reuses the same
// Page component with a changing slug input, so its resource must reload and
// re-render rather than surface the "Cannot load page" error state. Direct
// SSR loads (pages.spec.ts) don't exercise that in-app hop.
test('navigates between legal pages client-side without a full reload', async ({
  page,
}) => {
  const legal = page.getByRole('navigation', { name: 'Legal' });

  await page.goto('/withdrawal');
  await expect(page.locator('h1')).toHaveText(withdrawalPageSeed.title);

  // A marker a full reload would wipe, proving the hops below stay in the SPA.
  await page.evaluate(() => {
    document.documentElement.dataset['spa'] = 'true';
  });

  await legal.getByRole('link', { name: 'Imprint' }).click();
  await expect(page).toHaveURL(/\/imprint$/);
  await expect(page.locator('h1')).toHaveText(imprintPageSeed.title);

  // A second hop re-exercises the reused component's resource reload.
  await legal.getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator('h1')).toHaveText(privacyPageSeed.title);

  await expect(page.locator('html')).toHaveAttribute('data-spa', 'true');
});

// The utility bar collapses out of view once scrolled off the top and comes
// back at the top again. It does that by sliding the header, not by resizing
// it, so its space is always reserved and the page content never jumps.
test('collapsing and restoring the utility bar never moves the page content', async ({
  page,
  isMobile,
}) => {
  // Structural, not a disabled test: the mobile project has no utility bar to
  // collapse, so there is nothing here to assert on a phone viewport.
  test.skip(isMobile, 'the utility bar is desktop-only');

  // Any listing long enough to scroll; a category's keeps the page stable
  // against whatever the rest of the suite adds to the catalogue.
  await page.goto('/catalog/espresso');
  const heading = page.locator('h1');
  // Position in *document* coordinates, so scrolling alone cannot change it.
  const headingTop = () =>
    heading.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  // Tailwind v4's translate utilities set `translate`, not `transform`, which
  // stays "none".
  const headerOffset = () =>
    page.locator('header').evaluate((el) => getComputedStyle(el).translate);

  const atRest = await headingTop();

  await page.evaluate(() => window.scrollTo(0, 400));
  // Guards the test itself: below the collapse threshold it would prove nothing.
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(96);
  // The header slid up by exactly the utility bar's height.
  await expect.poll(headerOffset).toBe('0px -40px');
  expect(await headingTop()).toBe(atRest);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(headerOffset).toBe('none');
  expect(await headingTop()).toBe(atRest);
});

// The attribution page and the file behind it only exist in a production
// build: `extractLicenses` writes 3rdpartylicenses.txt beside the server
// bundle, and the SSR tier serves it. The unit tests stub the fetch, so only
// this smoke test checks the wiring.
test('serves the third-party license notice behind the footer link', async ({
  page,
  request,
}) => {
  const notice = await request.get('/licenses.txt');
  expect(notice.status()).toBe(200);
  expect(await notice.text()).toContain('Package: ');

  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Legal' })
    .getByRole('link', { name: 'Licenses' })
    .click();

  await expect(page).toHaveURL(/\/licenses$/);
  await expect(page.locator('h1')).toHaveText('Licenses');
  // The list is fetched on hydration, so any entry proves the round trip.
  await expect(page.getByText('@angular/core', { exact: true })).toBeVisible();
  // The copied-in glyphs, which the build cannot see, are appended to it.
  await expect(page.getByText('lucide-static', { exact: true })).toBeVisible();
});

// The marks beside the enquiry button are files in the deployment's assets
// mount, painted as masks. A unit test can only check that the link carries
// the right url; whether the mount actually answers for it is a question about
// the container, which is here.
test('serves the marks for the places the shop also exists', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const link = page.getByRole('contentinfo').getByRole('link', {
    name: 'Marktplatz',
  });
  await expect(link).toHaveAttribute(
    'href',
    'https://marktplatz.example/shops/coffee-kontor',
  );

  const icon = await request.get('/marktplatz.svg');
  expect(icon.status()).toBe(200);
  expect(await icon.text()).toContain('<svg');
});
