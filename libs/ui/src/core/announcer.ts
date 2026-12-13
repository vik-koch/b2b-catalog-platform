import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';

/** Long enough for a region just added to be in the tree before its text. */
const SETTLE_MS = 100;

/**
 * Says a message to a screen reader, politely. One live region, kept inside
 * the modal <dialog> that is open, if any: showModal() makes the rest of the
 * page inert, a region outside it with it, and an inert region says nothing.
 * The text is set a moment after clearing, so the same message twice is
 * still heard twice.
 */
@Injectable({ providedIn: 'root' })
export class Announcer {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly regions = new WeakMap<Element, HTMLElement>();
  private timer: ReturnType<typeof setTimeout> | undefined;

  announce(message: string): void {
    if (!this.browser) return;
    const region = this.regionIn(this.container());
    region.textContent = '';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (region.textContent = message), SETTLE_MS);
  }

  /** The modal holding the focus, else the last one open, else the page. */
  private container(): Element {
    const modals = [...this.document.querySelectorAll('dialog')].filter(
      (dialog) => dialog.open && isModal(dialog),
    );
    const active = this.document.activeElement;
    return (
      modals.find((dialog) => active && dialog.contains(active)) ??
      modals.at(-1) ??
      this.document.body
    );
  }

  private regionIn(container: Element): HTMLElement {
    const known = this.regions.get(container);
    if (known?.isConnected) return known;
    const region = this.document.createElement('div');
    region.className = 'sr-only';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    container.append(region);
    this.regions.set(container, region);
    return region;
  }
}

function isModal(dialog: HTMLDialogElement): boolean {
  try {
    return dialog.matches(':modal');
  } catch {
    // jsdom knows no :modal.
    return false;
  }
}
