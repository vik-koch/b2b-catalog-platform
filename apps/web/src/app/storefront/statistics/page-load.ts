/** A document as far as prerendering goes; `prerendering` is newer than
 * some DOM typings. */
type Prerenderable = Pick<Document, 'addEventListener'> & {
  readonly prerendering?: boolean;
};

/**
 * Runs `run` once the page is shown. A browser may load and run a page before
 * anyone opens it, from an address still being typed: such a page waits until
 * it is opened, which may be never.
 */
export function whenShown(document: Prerenderable, run: () => void): void {
  if (!document.prerendering) {
    run();
    return;
  }
  document.addEventListener('prerenderingchange', () => run(), { once: true });
}

/** Whether the load that opened the page only repeated an earlier one: a
 * reload or a step back or forward, which keeps the first load's referrer. */
export function loadRepeated(document: Document): boolean {
  const navigation = document.defaultView?.performance.getEntriesByType(
    'navigation',
  )[0] as PerformanceNavigationTiming | undefined;
  return navigation?.type === 'reload' || navigation?.type === 'back_forward';
}
