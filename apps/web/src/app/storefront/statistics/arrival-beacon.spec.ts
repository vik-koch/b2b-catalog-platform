import { arrivalOf, whenShown } from './arrival-beacon';

describe('arrivalOf', () => {
  const load = (url: string, referrer = '', type = 'navigate') => ({
    url: `https://shop.example${url}`,
    referrer,
    type,
  });

  it('sends the host a visit came from, never the address', () => {
    expect(
      arrivalOf(load('/catalog', 'https://www.google.de/search?q=espresso')),
    ).toEqual({
      referrerHost: 'www.google.de',
      source: undefined,
      medium: undefined,
      adNetwork: undefined,
    });
  });

  it('sends the link’s campaign tag', () => {
    expect(
      arrivalOf(load('/?utm_source=google&utm_medium=maps&utm_campaign=x')),
    ).toEqual({
      referrerHost: undefined,
      source: 'google',
      medium: 'maps',
      adNetwork: undefined,
    });
  });

  it('reports a visit with nothing to go by, which is a direct one', () => {
    expect(arrivalOf(load('/'))).toEqual({
      referrerHost: undefined,
      source: undefined,
      medium: undefined,
      adNetwork: undefined,
    });
  });

  it.each([
    ['gclid', 'google'],
    ['gbraid', 'google'],
    ['msclkid', 'microsoft'],
  ])('names the ad network a %s belongs to, never the id', (param, network) => {
    const arrival = arrivalOf(
      load(`/?${param}=Cj0KCQiA-secret`, 'https://www.google.com/'),
    );

    expect(arrival?.adNetwork).toBe(network);
    expect(JSON.stringify(arrival)).not.toContain('secret');
  });

  it.each(['reload', 'back_forward'])(
    'counts no %s, which keeps the first load’s referrer',
    (type) => {
      expect(arrivalOf(load('/', 'https://www.bing.com/', type))).toBeNull();
    },
  );

  it('counts no load from the shop’s own pages', () => {
    expect(arrivalOf(load('/catalog', 'https://shop.example/cart'))).toBeNull();
  });

  it('counts no staff page', () => {
    expect(arrivalOf(load('/admin/orders'))).toBeNull();
  });

  it('drops a port from the host', () => {
    expect(
      arrivalOf(load('/', 'http://partner.example:8080/x'))?.referrerHost,
    ).toBe('partner.example');
  });
});

describe('whenShown', () => {
  it('runs at once on a page that is shown', () => {
    const run = vi.fn();

    whenShown(Object.assign(new EventTarget(), { prerendering: false }), run);

    expect(run).toHaveBeenCalledOnce();
  });

  it('waits until a prerendered page is opened, and runs once', () => {
    const page = Object.assign(new EventTarget(), { prerendering: true });
    const run = vi.fn();

    whenShown(page, run);
    expect(run).not.toHaveBeenCalled();

    page.dispatchEvent(new Event('prerenderingchange'));
    page.dispatchEvent(new Event('prerenderingchange'));
    expect(run).toHaveBeenCalledOnce();
  });
});
