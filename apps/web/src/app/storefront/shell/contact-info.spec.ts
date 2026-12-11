import { TestBed } from '@angular/core/testing';

import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../platform/config/deployment-config.fixture';
import { ContactInfo } from './contact-info';

async function render(contact: DeploymentConfigFile['contact']) {
  const config: DeploymentConfigFile = { ...defaultDeploymentConfig, contact };
  TestBed.configureTestingModule({
    imports: [ContactInfo],
    providers: [{ provide: DEPLOYMENT_CONFIG, useValue: config }],
  });
  const fixture = TestBed.createComponent(ContactInfo);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

function hrefs(el: HTMLElement): (string | null)[] {
  return Array.from(el.querySelectorAll('a')).map((a) =>
    a.getAttribute('href'),
  );
}

const phone = {
  href: 'tel:+49401234567',
  label: '+49 40 1234567',
  glyph: 'phone',
} as const;
const mail = {
  href: 'mailto:a@b.example',
  label: 'a@b.example',
  glyph: 'mail',
} as const;
const chat = {
  href: 'https://chat.example/shop',
  label: 'Chat',
  icon: 'chat.svg',
  width: 20,
  height: 16,
} as const;

describe('ContactInfo', () => {
  it('draws every way to reach the shop in the order configured', async () => {
    const el = await render([chat, phone, mail]);

    expect(hrefs(el)).toEqual([
      'https://chat.example/shop',
      'tel:+49401234567',
      'mailto:a@b.example',
    ]);
    // The label is the shown text, spacing and all.
    expect(el.textContent).toContain('+49 40 1234567');
  });

  it('marks an entry with its glyph, or paints its picture as a mask', async () => {
    const el = await render([phone, chat]);
    const [call, page] = Array.from(el.querySelectorAll('a'));

    expect(call.querySelector('ui-icon')).not.toBeNull();
    expect(call.querySelector('.contact-mark')).toBeNull();
    const mask = page.querySelector<HTMLElement>('.contact-mark');
    expect(page.querySelector('ui-icon')).toBeNull();
    expect(mask?.style.getPropertyValue('--mark-icon')).toBe(
      'url("/chat.svg")',
    );
    // Reserved before the file arrives, so the pill does not move.
    expect(mask?.style.aspectRatio).toBe('20 / 16');
  });

  // A call or a mail hands over to another app; a page would replace the shop.
  it('opens only a page beside the shop', async () => {
    const el = await render([phone, chat]);
    const [call, page] = Array.from(el.querySelectorAll('a'));

    expect(call.getAttribute('target')).toBeNull();
    expect(page.getAttribute('target')).toBe('_blank');
    expect(page.getAttribute('rel')).toBe('noopener noreferrer');
  });

  // FR-NAV-05: the footer and the phone's menu still carry it.
  it('leaves out an entry kept out of the header', async () => {
    const el = await render([phone, { ...mail, header: false }, chat]);

    expect(hrefs(el)).toEqual([
      'tel:+49401234567',
      'https://chat.example/shop',
    ]);
  });

  it('renders nothing when no contact is configured', async () => {
    expect(hrefs(await render(undefined))).toEqual([]);
  });

  it('renders nothing for an empty list', async () => {
    expect(hrefs(await render([]))).toEqual([]);
  });
});
