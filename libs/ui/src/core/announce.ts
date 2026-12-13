import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

import { Announcer } from './announcer';

/**
 * Says its text once drawn, for a message that appears because of what was
 * just done ("Saved", "Sent"). A live role on the message itself is heard
 * only where the region was on the page before its text: one drawn with its
 * text is read by some screen readers and not by others. Not for a message
 * drawn with the page, which would be read out on every visit.
 *
 *   @if (sent()) {
 *     <p uiAnnounce class="text-success">{{ text.sent }}</p>
 *   }
 *
 * An error that refuses something keeps `role="alert"`, which is heard as
 * it is inserted.
 */
@Directive({ selector: '[uiAnnounce]' })
export class Announce {
  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const announcer = inject(Announcer);
    afterNextRender(() => {
      const text = host.textContent?.replace(/\s+/g, ' ').trim();
      if (text) announcer.announce(text);
    });
  }
}
