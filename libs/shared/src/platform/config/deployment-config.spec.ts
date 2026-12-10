import { deploymentConfigShape } from './deployment-config';

const { timeZone } = deploymentConfigShape;

describe('timeZone', () => {
  // A zone is used only when a date is formatted, so a typo left to runtime
  // is a shop that boots cleanly and then refuses every order.
  it('refuses a zone name the platform does not know, at config time', () => {
    expect(timeZone.safeParse('Europe/Berlim').success).toBe(false);
  });

  it('accepts a zone name, UTC and a fixed offset, which are zones too', () => {
    for (const zone of ['Europe/Berlin', 'UTC', 'Etc/GMT+3']) {
      expect(timeZone.safeParse(zone).success).toBe(true);
    }
  });
});

describe('contact', () => {
  const contact = deploymentConfigShape.contact;
  const accepts = (entry: object) => contact.safeParse([entry]).success;

  it('takes a call, a mail and a page, each with a glyph or a picture', () => {
    expect(
      contact.safeParse([
        { href: 'tel:+49401234567', label: '+49 40 1234567', glyph: 'phone' },
        {
          href: 'mailto:hi@shop.example',
          label: 'hi@shop.example',
          glyph: 'mail',
        },
        {
          href: 'https://wa.me/49401234567',
          label: 'WhatsApp',
          icon: 'wa.svg',
        },
        {
          href: 'https://t.me/shop',
          label: 'Telegram',
          icon: 'telegram.svg',
          width: 20,
          height: 16,
        },
      ]).success,
    ).toBe(true);
  });

  // A page of its own may be anything, but a link that runs script or
  // leaves the encrypted web is not a way to reach a shop.
  it('refuses any other kind of address', () => {
    for (const href of [
      'http://shop.example',
      'javascript:alert(1)',
      '+49 40 1',
    ]) {
      expect(accepts({ href, label: 'x', glyph: 'link' })).toBe(false);
    }
  });

  it('wants exactly one mark', () => {
    expect(accepts({ href: 'tel:+491', label: 'x' })).toBe(false);
    expect(
      accepts({ href: 'tel:+491', label: 'x', glyph: 'phone', icon: 'a.svg' }),
    ).toBe(false);
  });

  it('refuses a glyph the platform does not offer', () => {
    expect(accepts({ href: 'tel:+491', label: 'x', glyph: 'whatsapp' })).toBe(
      false,
    );
  });

  // A glyph is drawn at the text's size, so only a picture is sized.
  it('sizes only a picture, and only by both sides', () => {
    const picture = { href: 'https://t.me/s', label: 'x', icon: 'a.svg' };
    expect(accepts({ ...picture, width: 20 })).toBe(false);
    expect(
      accepts({
        href: 'tel:+491',
        label: 'x',
        glyph: 'phone',
        width: 1,
        height: 1,
      }),
    ).toBe(false);
  });

  it('refuses the old phone-and-email block', () => {
    expect(
      contact.safeParse({ phone: '+491', email: 'a@b.example' }).success,
    ).toBe(false);
  });
});
