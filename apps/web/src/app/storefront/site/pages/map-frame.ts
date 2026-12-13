import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { MapEmbed } from '@b2b-catalog-platform/shared/core/site';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';

import { SITE_CONFIG } from '../../../core/site/site-config';
import { ConsentService } from '../cookie-consent/consent.service';
import { STOREFRONT_SITE_TEXT } from '../site-text';

/** The one place a map embed is created: one that sets cookies waits for
 * consent behind a placeholder. */
@Component({
  selector: 'app-map-frame',
  host: {
    '(document:keydown.tab)': 'noteTab()',
    '(document:keydown.shift.tab)': 'noteTab()',
    '(window:blur)': 'followFocus()',
    '(window:focus)': 'framed.set(false)',
  },
  imports: [Button],
  template: `
    @if (visible()) {
      <!-- Focus inside another site's document matches nothing here, not even
           :focus-within, so the frame's focus is followed by hand. -->
      <iframe
        #frame
        [src]="safeUrl()"
        [title]="title()"
        class="w-full rounded-lg border border-edge"
        [class.focus-ring]="framed()"
        [class]="shapeClass()"
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>
    } @else {
      <div
        class="flex w-full flex-col items-center justify-center gap-4
               rounded-lg border border-edge bg-surface p-6 text-center
               text-sm text-ink-subtle"
        [class]="shapeClass()"
      >
        <p class="max-w-md">{{ notice }}</p>
        <!-- The banner's consent, given here instead. -->
        @if (text.load; as load) {
          <button uiButton variant="secondary" (click)="consent.accept()">
            {{ load }}
          </button>
        }
      </div>
    }
  `,
})
export class MapFrame {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly consent = inject(ConsentService);

  readonly map = input.required<MapEmbed>();
  readonly title = input('Map');
  /** For a page with one map: a landscape frame on a phone is too short to
   * read a street in. Short of the screen, so a drag past it still scrolls. */
  readonly portraitOnPhone = input(false);

  protected readonly shapeClass = computed(() =>
    this.portraitOnPhone() ? 'aspect-[3/4] sm:aspect-video' : 'aspect-video',
  );

  protected readonly text = inject(STOREFRONT_SITE_TEXT).map;
  protected readonly notice = fillText(this.text.consentNotice, {
    provider: inject(SITE_CONFIG).mapProvider,
  });

  // Deployment-owned, and a URL only: trusted as a resource, never as script.
  protected readonly safeUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.map().url),
  );

  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  /** Whether the keyboard is inside the map: the page loses focus to it. A
   * click in loses it too, so only a Tab just before counts, as
   * :focus-visible would judge it. */
  protected readonly framed = signal(false);
  private tabbedAt = -Infinity;

  protected noteTab(): void {
    this.tabbedAt = performance.now();
  }

  protected followFocus(): void {
    const frame = this.frame()?.nativeElement;
    const tabbed = performance.now() - this.tabbedAt < 500;
    this.framed.set(
      tabbed && !!frame && frame.ownerDocument.activeElement === frame,
    );
  }

  protected readonly visible = computed(
    () => !this.map().consentRequired || this.consent.canUse(),
  );
}
