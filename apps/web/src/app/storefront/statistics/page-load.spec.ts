import { loadRepeated, whenShown } from './page-load';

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

describe('loadRepeated', () => {
  const opened = (type?: string) =>
    ({
      defaultView: {
        performance: {
          getEntriesByType: () => (type ? [{ type }] : []),
        },
      },
    }) as unknown as Document;

  it.each(['reload', 'back_forward'])('takes %s for a repeat', (type) => {
    expect(loadRepeated(opened(type))).toBe(true);
  });

  it('takes a new load, or one the browser does not name, for none', () => {
    expect(loadRepeated(opened('navigate'))).toBe(false);
    expect(loadRepeated(opened())).toBe(false);
  });
});
