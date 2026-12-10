import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { withSite } from '../../core/site/site-config.fixture';
import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../platform/config/deployment-config.fixture';
import { SHARED_TEXT } from '../../platform/config/shared-text';
import { defaultSharedText } from '../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../platform/config/storefront-text.fixture';
import { defaultStorefrontSiteText } from '../site/site-text.fixture';
import { Footer } from './footer';

const phone = {
  href: 'tel:+4940123',
  label: '+49 40 123',
  glyph: 'phone',
} as const;
const mail = {
  href: 'mailto:hi@shop.example',
  label: 'hi@shop.example',
  glyph: 'mail',
} as const;

function config(cookieConsentEnabled: boolean): DeploymentConfigFile {
  return withSite({ cookieConsentEnabled });
}

async function render(enabled: boolean) {
  return renderWith(config(enabled));
}

async function renderWith(deployment: DeploymentConfigFile) {
  TestBed.configureTestingModule({
    imports: [Footer],
    providers: [
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: DEPLOYMENT_CONFIG, useValue: deployment },
    ],
  });
  const fixture = TestBed.createComponent(Footer);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

function buttonLabels(el: HTMLElement): string[] {
  return Array.from(el.querySelectorAll('button')).map(
    (b) => b.textContent?.trim() ?? '',
  );
}

describe('Footer', () => {
  beforeEach(() => localStorage.clear());

  it('shows the "Cookie settings" control when consent is enabled', async () => {
    const el = await render(true);
    expect(buttonLabels(el)).toContain(
      defaultStorefrontSiteText.consent.settings,
    );
  });

  it('hides the "Cookie settings" control when consent is disabled', async () => {
    const el = await render(false);
    expect(buttonLabels(el)).not.toContain(
      defaultStorefrontSiteText.consent.settings,
    );
  });

  it('renders the copyright as a range ending in the current year', async () => {
    const el = await render(false);
    const { name, startYear } = defaultDeploymentConfig.branding;
    expect(el.textContent).toContain(
      `© ${name} ${startYear}–${new Date().getFullYear()}`,
    );
  });

  // New Year's Eve in UTC is already New Year's Day in Auckland.
  it('ends the range in the shop’s year', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-31T12:00:00Z'));
      const el = await renderWith({
        ...defaultDeploymentConfig,
        timeZone: 'Pacific/Auckland',
      });

      expect(el.textContent).toContain('–2027');
    } finally {
      vi.useRealTimers();
    }
  });

  it('always renders the legal nav links', async () => {
    const el = await render(false);
    expect(el.textContent).toContain(defaultSharedText.nav['privacy']);
    expect(el.textContent).toContain(defaultSharedText.nav['imprint']);
  });

  // The attribution page is a code route, so only footerNav decides whether it
  // is linked; a deployment drops it there.
  it('links the license notice when the deployment lists it', async () => {
    const el = await render(false);
    expect(el.textContent).toContain(defaultSharedText.nav['licenses']);
  });

  // FR-NAV-07. The mark is a mask, so the link's words are what identifies it;
  // the icon file reaches CSS as a custom property on the span beside them.
  it('links the places the deployment also exists, in configured order', async () => {
    const el = await render(false);
    const configured = defaultDeploymentConfig.site.elsewhere ?? [];
    expect(configured.length).toBeGreaterThan(0);

    const links = Array.from(
      el.querySelectorAll<HTMLAnchorElement>('a[rel="noopener noreferrer"]'),
    );
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      configured.map((link) => link.url),
    );
    expect(links.map((a) => a.textContent?.trim())).toEqual(
      configured.map((link) => link.label),
    );
    expect(
      links.map((a) =>
        a
          .querySelector<HTMLElement>('.elsewhere-mark')
          ?.style.getPropertyValue('--mark-icon'),
      ),
    ).toEqual(configured.map((link) => `url("/${link.icon}")`));
  });

  it("keeps each mark's room before its file arrives", async () => {
    const el = await renderWith(
      withSite({
        elsewhere: [
          { label: 'Square', url: 'https://a.example', icon: 'a.svg' },
          {
            label: 'Wide',
            url: 'https://b.example',
            icon: 'b.svg',
            width: 96,
            height: 24,
          },
        ],
      }),
    );
    const marks = Array.from(
      el.querySelectorAll<HTMLElement>('.elsewhere-mark'),
    );
    expect(marks.map((mark) => mark.style.aspectRatio)).toEqual([
      '1 / 1',
      '96 / 24',
    ]);
  });

  it('shows nothing beside the enquiry button when nothing is configured', async () => {
    const el = await renderWith(withSite({ elsewhere: [] }));
    expect(el.querySelector('.elsewhere-mark')).toBeNull();
  });

  // NFR-LEGAL-02. The line names the seller and their numbers, then reaches
  // them through the header's contact unless it has one of its own.
  it('names the seller with their numbers and contact, in that order', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: { name: 'Shop Ltd', registration: ['Reg 1', 'Tax 2'] },
      contact: [phone, mail],
    });
    const line = el.querySelector('address');
    const parts = Array.from(
      line?.querySelectorAll('.whitespace-nowrap') ?? [],
    ).map((part) => part.textContent?.trim());
    expect(parts).toEqual([
      'Shop Ltd',
      'Reg 1',
      'Tax 2',
      '+49 40 123',
      'hi@shop.example',
    ]);
    const hrefs = Array.from(line?.querySelectorAll('a') ?? []).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs).toEqual(['tel:+4940123', 'mailto:hi@shop.example']);
    // The way to reach them is a line of its own, under who they are.
    expect(line?.querySelector('.block')?.textContent?.trim()).toMatch(
      /^\+49 40 123\s*·\s*hi@shop\.example$/,
    );
  });

  it('leaves the contact out of the seller line when none is configured', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: { name: 'Shop Ltd', registration: ['Reg 1'] },
      contact: undefined,
    });
    const line = el.querySelector('address');
    // One separator between the two parts, none left dangling after them.
    expect(line?.querySelectorAll('[aria-hidden="true"]').length).toBe(1);
    expect(line?.querySelector('a')).toBeNull();
  });

  it("uses the seller line's own contact in place of the header's", async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: {
        name: 'Shop Ltd',
        registration: ['Reg 1'],
        contact: [
          {
            href: 'mailto:legal@shop.example',
            label: 'legal@shop.example',
            glyph: 'mail',
          },
        ],
      },
      contact: [phone, mail],
    });
    const hrefs = Array.from(
      el.querySelector('address')?.querySelectorAll('a') ?? [],
    ).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['mailto:legal@shop.example']);
  });

  it('shows no contact on the seller line when its own is empty', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: { name: 'Shop Ltd', registration: ['Reg 1'], contact: [] },
      contact: [phone, mail],
    });
    expect(el.querySelector('address a')).toBeNull();
  });

  it('shows no seller line when the deployment configures none', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: undefined,
    });
    expect(el.querySelector('address')).toBeNull();
  });

  it('omits the license notice link when the deployment drops it', async () => {
    const { pages } = defaultDeploymentConfig.site;
    const el = await renderWith(
      withSite({
        pages: {
          ...pages,
          footerNav: pages.footerNav.filter(
            (segment) => segment !== 'licenses',
          ),
        },
      }),
    );

    expect(el.textContent).not.toContain(defaultSharedText.nav['licenses']);
  });
});
