import { expect, Page, test } from '@playwright/test';

/*
 * A touch screen keeps `:hover` on whatever was tapped last, so a hover colour
 * that is not gated to a pointer that can hover stays lit after the finger has
 * gone. An emulated tap leaves no `:hover` behind, so the state a real one
 * leaves is forced instead. The facet disclosure's frame and chevron answered
 * the toggle's hover through selectors of their own.
 */

const TOGGLE = 'button[aria-controls="facet-panel"]';

/** The colours the toggle's hover reaches, before and while it is forced. */
async function hoverColours(page: Page) {
  await page.goto('/catalog/filter');
  const toggle = page.locator(TOGGLE);
  await expect(toggle).toBeVisible();

  const frame = page.locator('[uidisclosureframe]', { has: toggle });
  const chevron = toggle.locator('ui-icon').last();
  const colours = async () => ({
    frame: await frame.evaluate((el) => getComputedStyle(el).borderColor),
    chevron: await chevron.evaluate((el) => getComputedStyle(el).color),
  });
  const before = await colours();

  const devtools = await page.context().newCDPSession(page);
  await devtools.send('DOM.enable');
  await devtools.send('CSS.enable');
  const { root } = await devtools.send('DOM.getDocument');
  const { nodeId } = await devtools.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: TOGGLE,
  });
  await devtools.send('CSS.forcePseudoState', {
    nodeId,
    forcedPseudoClasses: ['hover'],
  });
  // Past the colour transition, so a change has landed.
  await page.waitForTimeout(300);
  return { before, hovered: await colours() };
}

test.describe('a kept hover', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'forcing a state needs DevTools',
  );

  test('draws nothing on a touch screen', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'only a touch screen keeps a hover');

    const { before, hovered } = await hoverColours(page);
    // The emulated phone reports what a real one does, or this proves nothing.
    expect(await page.evaluate('matchMedia("(hover: hover)").matches')).toBe(
      false,
    );
    expect(hovered).toEqual(before);
  });

  // The same forcing, where hover is real: it must show, or the case above
  // would pass whatever the styles did.
  test('still shows under a mouse', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'a mouse hovers');
    // Narrow enough that the filters are a disclosure, not a column.
    await page.setViewportSize({ width: 800, height: 900 });

    const { before, hovered } = await hoverColours(page);
    expect(hovered.chevron).not.toEqual(before.chevron);
  });
});
