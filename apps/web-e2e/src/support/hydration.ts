import { expect, Page } from '@playwright/test';

/**
 * Waits until Angular has taken over the server's HTML. Until then a typed
 * value is overwritten by the first binding and a press does nothing, which a
 * slow engine (WebKit) shows where Chromium wins the race. Angular strips
 * `ngh` from each component it hydrates, the shell first and the routed page
 * after its navigation, so none left means all of it.
 */
export async function hydrated(page: Page): Promise<void> {
  await expect(page.locator('[ngh]')).toHaveCount(0);
}
