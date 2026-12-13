import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
} from '@angular/core';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { ContactMark, headerContact, opensApart } from './contact-mark';

/**
 * The configured ways to reach the shop (FR-NAV-05), on one line that gives
 * ground: the box is one row tall and a wrapped link is clipped, so each
 * shows whole or not at all, and the first ones stay. The row is the header
 * row's 32px, which leaves a link's focus ring room above and below; the side
 * padding, given back by the margin, is its room at either end. A clipped
 * link is hidden too, or Tab would land on it out of sight.
 */
@Component({
  selector: 'app-contact-info',
  imports: [ContactMark],
  host: {
    class: `-mx-1 flex h-8 min-w-0 flex-wrap content-start items-center
            gap-x-4 overflow-hidden px-1 py-1`,
  },
  template: `
    @for (link of contact; track link.href) {
      <a
        [href]="link.href"
        [attr.target]="opensApart(link) ? '_blank' : null"
        [attr.rel]="opensApart(link) ? 'noopener noreferrer' : null"
        [class]="linkClass"
      >
        <app-contact-mark [link]="link" />
        {{ link.label }}
      </a>
    }
  `,
})
export class ContactInfo {
  protected readonly contact = headerContact(inject(DEPLOYMENT_CONFIG).contact);

  /** `whitespace-nowrap`, so a link wraps whole. 24px tall, the target
   * floor, which the row's padding leaves exactly. */
  protected readonly linkClass = `focus-box inline-flex items-center gap-1.5
                                  py-0.5 text-sm whitespace-nowrap
                                  text-ink-subtle transition-colors
                                  hover:text-accent`;

  protected readonly opensApart = opensApart;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    const hideWrapped = () => {
      const links = [...host.querySelectorAll('a')];
      const row = links[0]?.offsetTop;
      for (const link of links) {
        link.style.visibility = link.offsetTop === row ? '' : 'hidden';
      }
    };
    afterNextRender(() => {
      // jsdom has none.
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(hideWrapped);
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
