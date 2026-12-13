import { DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';

/**
 * Marks an element focused by a press with `data-pointer-focus` until it
 * blurs, so a field clicked into shows focus on its edge alone while one
 * tabbed into wears the ring as well (ui.css). Browsers match `:focus-visible`
 * on a text field however it was focused, so only the page can tell.
 *
 * A key press, not a focus, ends the pointer's turn: typing into a clicked
 * field keeps it unringed, as the mark stays until blur, and the Tab that
 * leaves it rings the next one. A focus a click's handler moves elsewhere
 * (a dialog's first field) counts as the click's.
 *
 * Browser-only; constructed once at boot (app.config).
 */
@Injectable({ providedIn: 'root' })
export class PointerFocus {
  constructor() {
    const doc = inject(DOCUMENT);
    const listening = new AbortController();
    inject(DestroyRef).onDestroy(() => listening.abort());
    const options = { capture: true, signal: listening.signal };
    let pressed = false;
    doc.addEventListener('pointerdown', () => (pressed = true), options);
    doc.addEventListener('keydown', () => (pressed = false), options);
    doc.addEventListener(
      'focusin',
      (event) => {
        if (pressed && event.target instanceof Element)
          event.target.setAttribute('data-pointer-focus', '');
      },
      options,
    );
    doc.addEventListener(
      'focusout',
      (event) => {
        if (event.target instanceof Element)
          event.target.removeAttribute('data-pointer-focus');
      },
      options,
    );
  }
}
