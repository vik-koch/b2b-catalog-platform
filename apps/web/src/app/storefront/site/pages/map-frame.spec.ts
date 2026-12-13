import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MapEmbed } from '@b2b-catalog-platform/shared/core/site';
import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { withSite } from '../../../core/site/site-config.fixture';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { defaultStorefrontSiteText } from '../site-text.fixture';
import { MapFrame } from './map-frame';

interface ConsentState {
  readonly enabled?: boolean;
  readonly decision?: 'accepted' | 'rejected';
}

async function render(map: MapEmbed, consent: ConsentState = {}) {
  // ConsentService reads the record at construction, so seed it before DI.
  if (consent.decision) {
    localStorage.setItem(
      'cookie-consent',
      JSON.stringify({
        version: 1,
        choice: consent.decision,
        timestamp: new Date().toISOString(),
      }),
    );
  }
  // The consent gate only applies where the deployment enforces consent, which
  // is what each case sets via `consent.enabled`.
  const config: DeploymentConfigFile = withSite({
    cookieConsentEnabled: consent.enabled ?? false,
  });
  TestBed.configureTestingModule({
    imports: [MapFrame],
    providers: [
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: DEPLOYMENT_CONFIG, useValue: config },
    ],
  });
  const fixture = TestBed.createComponent(MapFrame);
  fixture.componentRef.setInput('map', map);
  fixture.componentRef.setInput('title', 'Test map');
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** The page losing focus to the frame, as a Tab into another site's map
 * does; `tabbed` presses the key first. */
async function focusFrame(el: HTMLElement, tabbed: boolean) {
  const iframe = el.querySelector('iframe') as HTMLIFrameElement;
  document.body.appendChild(el);
  if (tabbed) {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  }
  Object.defineProperty(document, 'activeElement', {
    configurable: true,
    get: () => iframe,
  });
  window.dispatchEvent(new Event('blur'));
  await TestBed.inject(ApplicationRef).whenStable();
  delete (document as { activeElement?: unknown }).activeElement;
  return iframe;
}

describe('MapFrame', () => {
  beforeEach(() => localStorage.clear());

  // Focus inside another site's frame matches no selector on this page.
  it('rings the frame when the keyboard moves into it', async () => {
    const el = await render({ url: 'https://maps.example/x' });

    const iframe = await focusFrame(el, true);

    expect(iframe.classList).toContain('focus-ring');
  });

  it('leaves a frame clicked into without a ring', async () => {
    const el = await render({ url: 'https://maps.example/x' });

    const iframe = await focusFrame(el, false);

    expect(iframe.classList).not.toContain('focus-ring');
  });

  it('renders a no-consent map as an iframe bound to the configured URL', async () => {
    const el = await render({ url: 'https://maps.example/x' });

    const iframe = el.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toBe('https://maps.example/x');
    expect(iframe?.getAttribute('title')).toBe('Test map');
  });

  it('shows the placeholder, not the iframe, when consent is required and not granted', async () => {
    const el = await render(
      { url: 'https://maps.example/x', consentRequired: true },
      { enabled: true },
    );

    expect(el.querySelector('iframe')).toBeNull();
    expect(el.textContent).toContain(defaultDeploymentConfig.site.mapProvider);
    expect(el.textContent).not.toContain('{provider}');
  });

  // Click-to-load: the placeholder itself gives the consent the banner asks
  // for, so a visitor who said no there can still choose to see the map.
  it('loads a consent-required map from its placeholder, recording consent', async () => {
    const el = await render(
      { url: 'https://maps.example/embed', consentRequired: true },
      { enabled: true, decision: 'rejected' },
    );
    const load = [...el.querySelectorAll('button')].find(
      (button) =>
        button.textContent?.trim() === defaultStorefrontSiteText.map.load,
    );
    load?.click();
    TestBed.tick();

    expect(el.querySelector('iframe')).not.toBeNull();
    expect(
      JSON.parse(localStorage.getItem('cookie-consent') ?? '{}'),
    ).toMatchObject({
      choice: 'accepted',
    });
  });

  it('renders the iframe for a consent-required map once accepted', async () => {
    const el = await render(
      { url: 'https://maps.example/x', consentRequired: true },
      { enabled: true, decision: 'accepted' },
    );

    expect(el.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://maps.example/x',
    );
  });

  it('renders a consent-required map freely where consent is not enforced', async () => {
    // Flag off (no-rules jurisdiction): loads without a banner.
    const el = await render(
      { url: 'https://maps.example/x', consentRequired: true },
      { enabled: false },
    );

    expect(el.querySelector('iframe')).not.toBeNull();
  });
});
