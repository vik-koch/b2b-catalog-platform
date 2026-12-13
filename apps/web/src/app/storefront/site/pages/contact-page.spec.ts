import { TestBed } from '@angular/core/testing';

import { ContactLocation } from '@b2b-catalog-platform/shared/core/site';
import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { PageService } from '../../../core/site/page.service';
import { withSite } from '../../../core/site/site-config.fixture';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { EditModeService } from '../../../platform/edit-mode/edit-mode.service';
import { ContactPage } from './contact-page';

/** The page's prose is a Page body now; the locations around it stay config. */
const contactBody = {
  title: 'Contact',
  bodyHtml: '<p>Visit us or get in touch.</p>',
  updatedAt: '2026-07-31T10:00:00.000Z',
};

function config(locations: readonly ContactLocation[]): DeploymentConfigFile {
  return withSite({ locations });
}

async function render(
  locations: readonly ContactLocation[],
  getPage: () => Promise<typeof contactBody | null> = async () => contactBody,
) {
  TestBed.configureTestingModule({
    imports: [ContactPage],
    providers: [
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: DEPLOYMENT_CONFIG, useValue: config(locations) },
      { provide: PageService, useValue: { getPage } },
      {
        provide: EditModeService,
        useValue: {
          enabled: () => false,
          settled: () => true,
          registerEditable: () => () => undefined,
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ContactPage);
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ContactPage', () => {
  it('renders a location with its name, description and map iframe', async () => {
    const el = await render([
      {
        name: 'HQ',
        description: 'Main St 1',
        map: { url: 'https://maps.example/hq' },
      },
    ]);

    expect(el.querySelector('h1')?.textContent).toContain(
      defaultSharedText.nav['contact'],
    );
    expect(el.textContent).toContain('HQ');
    expect(el.textContent).toContain('Main St 1');

    const iframe = el.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe('https://maps.example/hq');
    expect(iframe?.getAttribute('title')).toContain('HQ');
  });

  it('renders the editable page body above the office list', async () => {
    const el = await render([
      { name: 'HQ', map: { url: 'https://maps.example/hq' } },
    ]);

    expect(el.querySelector('.prose')?.innerHTML).toContain(
      'Visit us or get in touch.',
    );
  });

  it('renders one map per location, so multi-location needs no code change', async () => {
    const el = await render([
      { name: 'North', map: { url: 'https://maps.example/n' } },
      { name: 'South', map: { url: 'https://maps.example/s' } },
    ]);

    expect(el.querySelectorAll('iframe').length).toBe(2);
    expect(el.textContent).toContain('North');
    expect(el.textContent).toContain('South');
  });

  const locations = [{ name: 'HQ', map: { url: 'https://maps.example/hq' } }];

  it('shows the load error instead of a half page when the body fails', async () => {
    // The office list under an empty heading would pass as the page in a 200;
    // LoadErrorView answers 503.
    const el = await render(locations, () => Promise.reject(new Error('down')));

    expect(el.textContent).toContain(
      defaultStorefrontText.errors.cannotLoadTitle,
    );
    expect(el.querySelector('iframe')).toBeNull();
  });

  // The offices are what a visitor came for; the prose is only an addition.
  it('shows the offices under the page name when the page has no body yet', async () => {
    const el = await render(locations, async () => null);

    expect(el.querySelector('h1')?.textContent).toContain(
      defaultSharedText.nav['contact'],
    );
    expect(el.querySelector('iframe')).not.toBeNull();
    expect(el.textContent).not.toContain(
      defaultStorefrontText.errors.cannotLoadTitle,
    );
  });
});
