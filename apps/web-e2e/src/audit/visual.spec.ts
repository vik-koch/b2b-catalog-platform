import { expect, test } from '@playwright/test';

import { openRoute } from './open-route';
import { AUDIT_ROUTES, stateFile } from './routes';

/*
 * One full-page screenshot per audited page, compared with the baseline in
 * tmp/baselines/visual/. A refactor should leave every one of them unchanged;
 * a deliberate visual change shows up here and is accepted by retaking it.
 */
for (const route of AUDIT_ROUTES) {
  test.describe(() => {
    if (route.as) test.use({ storageState: stateFile(route.as) });
    const hidden = route.hide
      ? `${route.hide} { visibility: hidden !important; }`
      : '/* nothing hidden */';

    test(route.name, async ({ page, browserName }, { project }) => {
      // WebKit runs as an iPhone, and staff work on desktops (NFR-SEO-09).
      test.skip(
        browserName === 'webkit' &&
          route.as !== undefined &&
          route.as !== 'customer',
        'staff pages are not audited on a phone engine',
      );
      await openRoute(page, route);
      await page.addStyleTag({ content: hidden });
      await page.evaluate('document.fonts.ready');
      // A full-page capture scrolls nothing into view, so lazy images far
      // below the fold stay empty, and each engine stops at a different one.
      await page.evaluate(`Promise.all([...document.images].map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => undefined);
      }))`);
      await expect(page).toHaveScreenshot(
        ['visual', project.name, `${route.name}.png`],
        { fullPage: true, mask: route.mask?.(page) ?? [] },
      );
    });
  });
}
