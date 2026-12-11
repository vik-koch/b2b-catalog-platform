import { Component, inject } from '@angular/core';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { ContactMark, headerContact, opensApart } from './contact-mark';

/**
 * The configured ways to reach the shop as pills (FR-NAV-05), on one line
 * that gives ground: the box is one pill tall and a wrapped pill is clipped,
 * so each shows whole or not at all, and the first ones stay.
 */
@Component({
  selector: 'app-contact-info',
  imports: [ContactMark],
  host: {
    class:
      'flex h-7 min-w-0 flex-wrap content-start items-center overflow-hidden',
  },
  template: `
    @for (link of contact; track link.href) {
      <a
        [href]="link.href"
        [attr.target]="opensApart(link) ? '_blank' : null"
        [attr.rel]="opensApart(link) ? 'noopener noreferrer' : null"
        [class]="pillClass"
      >
        <app-contact-mark [link]="link" />
        {{ link.label }}
      </a>
    }
  `,
})
export class ContactInfo {
  protected readonly contact = headerContact(inject(DEPLOYMENT_CONFIG).contact);

  /** `whitespace-nowrap`, so a pill wraps whole. */
  protected readonly pillClass = `inline-flex items-center gap-1.5
                                  rounded-full px-2 py-1 text-sm
                                  whitespace-nowrap text-ink-subtle
                                  transition-colors
                                  hover:text-accent
                                  active:text-primary-press`;

  protected readonly opensApart = opensApart;
}
