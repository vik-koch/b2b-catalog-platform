import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { provideFakeProductCart } from '../../core/catalog/buying/product-cart.fixture';
import { SearchCounter } from '../../core/catalog/search-counter';
import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../platform/config/deployment-config.fixture';
import { SHARED_TEXT } from '../../platform/config/shared-text';
import { defaultSharedText } from '../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../platform/config/storefront-text.fixture';
import { Header } from './header';

async function render(
  url = '/',
  deployment: DeploymentConfigFile = defaultDeploymentConfig,
) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Header],
    providers: [
      provideFakeProductCart(),
      provideRouter([{ path: '**', children: [] }]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: DEPLOYMENT_CONFIG, useValue: deployment },
      { provide: SearchCounter, useValue: { searched: () => undefined } },
    ],
  });
  await TestBed.inject(Router).navigateByUrl(url);
  const fixture = TestBed.createComponent(Header);
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('Header', () => {
  // Search is the main way into a catalogue this size, so there is one field,
  // always in the document, on every route and width.
  it('carries one search field, on the results page and off it', async () => {
    const listing = await render('/catalog');
    expect(listing.el.querySelectorAll('app-search-field')).toHaveLength(1);
    expect(
      listing.el.querySelector('button[aria-controls="mobile-search"]'),
    ).toBeNull();

    const results = await render('/search?q=espresso');
    expect(results.el.querySelectorAll('app-search-field')).toHaveLength(1);
  });

  // Below `sm` the header is the page's masthead and scrolls away with it,
  // which leaves the bottom bar as the only permanent chrome on a phone. The
  // results page is the exception: there the field carries the query being
  // viewed, so it sticks at every width.
  it('sticks below sm on the results page only', async () => {
    const listing = await render('/catalog');
    const header = () =>
      listing.el.querySelector('header')?.className as string;
    expect(header()).toContain('sm:sticky');
    expect(header().split(' ')).not.toContain('sticky');

    const results = await render('/search?q=espresso');
    expect(
      (results.el.querySelector('header')?.className as string).split(' '),
    ).toContain('sticky');
  });

  // Every channel at every width: a narrow row narrows the address, never
  // drops it.
  it('carries every configured contact channel in both rows', async () => {
    const { el } = await render('/catalog');
    const contacts = Array.from(el.querySelectorAll('app-contact-info'));
    const { contact } = defaultDeploymentConfig;

    // Two instances, the phone's brand row and the utility bar; one shows.
    expect(contacts).toHaveLength(2);
    for (const info of contacts) {
      const hrefs = Array.from(info.querySelectorAll('a')).map((a) =>
        a.getAttribute('href'),
      );
      expect(hrefs).toEqual(contact?.map((link) => link.href));
    }
  });

  // Below `sm` the actions live in the bottom bar, so the header's copies are
  // display:none, out of the accessibility tree.
  it('keeps its own action group behind the sm breakpoint', async () => {
    const { el } = await render('/catalog');
    const group = el.querySelector('app-catalog-link')?.parentElement;

    expect(group?.className).toContain('hidden');
    expect(group?.className).toContain('sm:flex');
  });

  it('links the wordmark home, from both rows', async () => {
    const { el } = await render('/catalog');
    const home = Array.from(
      el.querySelectorAll<HTMLAnchorElement>('a[href="/"]'),
    );

    expect(home).toHaveLength(2);
    for (const link of home) {
      expect(link.getAttribute('aria-label')).toContain(
        defaultDeploymentConfig.branding.name,
      );
    }
  });
});
