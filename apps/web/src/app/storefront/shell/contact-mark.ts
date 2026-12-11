import { Component, computed, input } from '@angular/core';

import type {
  ContactGlyph,
  ContactLink,
} from '@b2b-catalog-platform/shared/platform';
import { Glyph } from '@b2b-catalog-platform/ui/icons/glyph';
import { linkIcon } from '@b2b-catalog-platform/ui/icons/glyphs/link';
import { mailIcon } from '@b2b-catalog-platform/ui/icons/glyphs/mail';
import { messageCircleIcon } from '@b2b-catalog-platform/ui/icons/glyphs/message-circle';
import { phoneIcon } from '@b2b-catalog-platform/ui/icons/glyphs/phone';
import { sendIcon } from '@b2b-catalog-platform/ui/icons/glyphs/send';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';

import { markRatio, markUrl } from './asset-mark';

const GLYPHS: Record<ContactGlyph, Glyph> = {
  phone: phoneIcon,
  mail: mailIcon,
  'message-circle': messageCircleIcon,
  send: sendIcon,
  link: linkIcon,
};

/** The entries the header draws; the footer and the phone's menu draw all. */
export function headerContact(
  links: readonly ContactLink[] | undefined,
): readonly ContactLink[] {
  return (links ?? []).filter((link) => link.header !== false);
}

/** A page outside the shop opens beside it; a call or a mail has no page. */
export function opensApart(link: ContactLink): boolean {
  return link.href.startsWith('https:');
}

/**
 * A way to reach the shop's mark (FR-NAV-05): a glyph, or the deployment's
 * picture painted in the text's colour, so either follows the link's hover
 * and neither is taller than the text beside it.
 */
@Component({
  selector: 'app-contact-mark',
  imports: [Icon],
  host: { class: 'inline-flex shrink-0' },
  template: `
    @if (glyph(); as glyph) {
      <ui-icon [glyph]="glyph" class="size-4" />
    } @else if (picture(); as picture) {
      <!-- Sized from config, so nothing moves when it loads. -->
      <span
        aria-hidden="true"
        class="contact-mark block h-4"
        [style.aspect-ratio]="markRatio(picture)"
        [style.--mark-icon]="markUrl(picture.icon)"
      ></span>
    }
  `,
})
export class ContactMark {
  readonly link = input.required<ContactLink>();

  protected readonly glyph = computed(() => {
    const link = this.link();
    return 'glyph' in link ? GLYPHS[link.glyph] : null;
  });
  protected readonly picture = computed(() => {
    const link = this.link();
    return 'icon' in link ? link : null;
  });

  protected readonly markRatio = markRatio;
  protected readonly markUrl = markUrl;
}
