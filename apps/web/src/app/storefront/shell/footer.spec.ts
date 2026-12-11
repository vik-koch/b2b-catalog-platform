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

  function group(el: HTMLElement, name: string): HTMLElement | null {
    return el.querySelector(`[aria-labelledby="footer-${name}"]`);
  }

  function links(scope: HTMLElement | null): HTMLAnchorElement[] {
    return Array.from(scope?.querySelectorAll('a') ?? []);
  }

  // FR-NAV-09: each group says what it is for.
  it('titles each group, the seller by their name', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: { name: 'Shop Ltd', registration: ['Reg 1'] },
    });
    const headings = Array.from(el.querySelectorAll('h2')).map((h) =>
      h.textContent?.trim(),
    );
    const { footer } = defaultStorefrontText;
    expect(headings).toEqual([
      'Shop Ltd',
      footer.legalHeading,
      footer.contactHeading,
      footer.elsewhereHeading,
    ]);
  });

  // FR-NAV-07. The mark is a mask, so the link's words are what identifies it;
  // the icon file reaches CSS as a custom property on the span beside them.
  it('links the places the deployment also exists, in configured order', async () => {
    const el = await render(false);
    const configured = defaultDeploymentConfig.site.elsewhere ?? [];
    expect(configured.length).toBeGreaterThan(0);

    const found = links(group(el, 'elsewhere'));
    expect(found.map((a) => a.getAttribute('href'))).toEqual(
      configured.map((link) => link.url),
    );
    expect(found.map((a) => a.textContent?.trim())).toEqual(
      configured.map((link) => link.label),
    );
    expect(found.map((a) => a.getAttribute('rel'))).toEqual(
      configured.map(() => 'noopener noreferrer'),
    );
    expect(
      found.map((a) =>
        a
          .querySelector<HTMLElement>('.elsewhere-mark')
          ?.style.getPropertyValue('--mark-icon'),
      ),
    ).toEqual(configured.map((link) => `url("/${link.icon}")`));
  });

  // A logotype already spells the name; the words stay for a screen reader.
  it('hides the words beside a mark that spells them', async () => {
    const el = await renderWith(
      withSite({
        elsewhere: [
          { label: 'Named', url: 'https://a.example', icon: 'a.svg' },
          {
            label: 'Wordmark',
            url: 'https://b.example',
            icon: 'b.svg',
            labelShown: false,
          },
        ],
      }),
    );
    const words = links(group(el, 'elsewhere')).map((a) =>
      a.querySelector('span:not(.elsewhere-mark)'),
    );
    expect(words.map((span) => span?.textContent?.trim())).toEqual([
      'Named',
      'Wordmark',
    ]);
    expect(words.map((span) => span?.classList.contains('sr-only'))).toEqual([
      false,
      true,
    ]);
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

  it('leaves the elsewhere group out when nothing is configured', async () => {
    const el = await renderWith(withSite({ elsewhere: [] }));
    expect(group(el, 'elsewhere')).toBeNull();
    expect(el.querySelector('.elsewhere-mark')).toBeNull();
  });

  // FR-NAV-05: the header may leave an entry out; the footer never does.
  it('lists every way to reach the shop, then the contact form', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      contact: [phone, { ...mail, header: false }],
    });
    expect(
      links(group(el, 'contact')).map((a) => a.getAttribute('href')),
    ).toEqual(['tel:+4940123', 'mailto:hi@shop.example', '/inquiry']);
    // Words only: here the marks belong to the places elsewhere.
    expect(
      group(el, 'contact')?.querySelector('ui-icon, .contact-mark'),
    ).toBeNull();
  });

  it('keeps the contact form when no contact is configured', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      contact: undefined,
    });
    expect(
      links(group(el, 'contact')).map((a) => a.getAttribute('href')),
    ).toEqual(['/inquiry']);
  });

  // NFR-LEGAL-02: who they are; the contact group is how to reach them.
  it('names the seller with their numbers, in order', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: { name: 'Shop Ltd', registration: ['Reg 1', 'Tax 2'] },
      contact: [phone, mail],
    });
    const seller = group(el, 'seller');
    expect(
      Array.from(seller?.querySelectorAll('li') ?? []).map((li) =>
        li.textContent?.trim(),
      ),
    ).toEqual(['Reg 1', 'Tax 2']);
    expect(links(seller)).toEqual([]);
  });

  it('shows no seller group when the deployment configures none', async () => {
    const el = await renderWith({
      ...defaultDeploymentConfig,
      seller: undefined,
    });
    expect(group(el, 'seller')).toBeNull();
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
