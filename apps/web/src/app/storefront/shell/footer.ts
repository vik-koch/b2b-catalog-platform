import { Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import {
  fillText,
  shopTimeZone,
  shopToday,
} from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';

import { SITE_CONFIG } from '../../core/site/site-config';
import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { SHARED_TEXT } from '../../platform/config/shared-text';
import { STOREFRONT_TEXT } from '../../platform/config/storefront-text';
import { PAGE_LINK } from '../platform/nav-action';
import { ConsentService } from '../site/cookie-consent/consent.service';
import { STOREFRONT_SITE_TEXT } from '../site/site-text';
import { markRatio, markUrl } from './asset-mark';
import { opensApart } from './contact-mark';
import { ScrollToTop } from './scroll-to-top';

@Component({
  imports: [RouterLink, RouterLinkActive, Button, ScrollToTop],
  selector: 'app-footer',
  template: `
    <footer
      class="bg-surface text-sm"
      [class.border-t]="!seamless()"
      [class.border-edge]="!seamless()"
    >
      <div class="mx-auto w-full max-w-328 px-4">
        <!-- Groups by purpose, in two pairs that belong together: who sells
             and the legal pages, then the ways to reach the shop. A pair
             sits side by side where it fits; from "lg" the pairs dissolve
             into one row of columns as wide as they need, with equal room
             between. A group with nothing to show is never drawn. -->
        <div class="flex flex-col gap-8 pt-8 lg:flex-row lg:justify-between">
          <div [class]="pair">
            @if (seller; as seller) {
              <section [class]="column" aria-labelledby="footer-seller">
                <h2 id="footer-seller" [class]="heading">{{ seller.name }}</h2>
                <ul class="flex flex-col gap-2 text-ink-subtle">
                  @for (number of seller.registration; track $index) {
                    <li>{{ number }}</li>
                  }
                </ul>
              </section>
            }
            <!-- Stacked and never behind a toggle: a legal link must be
               readily reachable. -->
            <nav [class]="column" aria-labelledby="footer-legal">
              <h2 id="footer-legal" [class]="heading">
                {{ text.footer.legalHeading }}
              </h2>
              <ul class="flex flex-col items-start gap-1 text-ink-subtle">
                @for (slug of legalSlugs; track slug) {
                  <li class="flex">
                    <a
                      [routerLink]="'/' + slug"
                      routerLinkActive
                      ariaCurrentWhenActive="page"
                      [attr.data-label]="nav[slug]"
                      [class]="pageLink"
                    >
                      {{ nav[slug] }}
                    </a>
                  </li>
                }
                <!-- Withdrawing is as easy as giving. -->
                @if (consent.enabled) {
                  <li class="flex">
                    <button
                      type="button"
                      [class]="link + ' cursor-pointer text-left'"
                      (click)="consent.withdraw()"
                    >
                      {{ siteText.consent.settings }}
                    </button>
                  </li>
                }
              </ul>
            </nav>
          </div>
          <div [class]="pair">
            <!-- FR-NAV-05: every entry, as the header may leave some out. Words
               only, in the primary colour: marks belong to the places
               elsewhere here, and the colour sets the group apart. -->
            <section [class]="column" aria-labelledby="footer-contact">
              <h2 id="footer-contact" [class]="heading">
                {{ text.footer.contactHeading }}
              </h2>
              <address class="not-italic">
                @if (contact.length) {
                  <ul class="mb-4 flex flex-col items-start gap-1 text-primary">
                    @for (entry of contact; track entry.href) {
                      <li class="flex">
                        <a
                          [href]="entry.href"
                          [attr.target]="opensApart(entry) ? '_blank' : null"
                          [attr.rel]="
                            opensApart(entry) ? 'noopener noreferrer' : null
                          "
                          [class]="link"
                        >
                          {{ entry.label }}
                        </a>
                      </li>
                    }
                  </ul>
                }
                <a uiButton routerLink="/inquiry">{{ nav['inquiry'] }}</a>
              </address>
            </section>
            <!-- FR-NAV-07. -->
            @if (elsewhere.length) {
              <section [class]="column" aria-labelledby="footer-elsewhere">
                <h2 id="footer-elsewhere" [class]="heading">
                  {{ text.footer.elsewhereHeading }}
                </h2>
                <ul class="flex flex-col items-start gap-1 text-ink-subtle">
                  @for (entry of elsewhere; track entry.url) {
                    <!-- A flex row, so a mark adds no line-box gap below the
                       words and every row is as tall as a plain link. -->
                    <li class="flex">
                      <a
                        [href]="entry.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        [class]="link + ' inline-flex items-center gap-2'"
                      >
                        <!-- Sized from config, so nothing moves when it loads. -->
                        <span
                          aria-hidden="true"
                          class="elsewhere-mark block h-5 shrink-0"
                          [style.aspect-ratio]="markRatio(entry)"
                          [style.--mark-icon]="markUrl(entry.icon)"
                        ></span>
                        <span [class.sr-only]="entry.labelShown === false">{{
                          entry.label
                        }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
        </div>
        <div class="flex items-center justify-between gap-4 py-4">
          <p class="text-xs text-ink-subtle">{{ copyright }}</p>
          <app-scroll-to-top />
        </div>
      </div>
    </footer>
  `,
})
export class Footer {
  /** No top border, for a page already on the footer's grey. */
  readonly seamless = input(false);

  private readonly config = inject(DEPLOYMENT_CONFIG);
  private readonly siteConfig = inject(SITE_CONFIG);

  protected readonly text = inject(STOREFRONT_TEXT);
  protected readonly siteText = inject(STOREFRONT_SITE_TEXT);
  protected readonly nav = inject(SHARED_TEXT).nav;
  protected readonly consent = inject(ConsentService);
  protected readonly branding = this.config.branding;
  protected readonly legalSlugs = this.siteConfig.pages.footerNav;
  /** FR-NAV-07. */
  protected readonly elsewhere = this.siteConfig.elsewhere ?? [];
  /** NFR-LEGAL-02. */
  protected readonly seller = this.config.seller;
  protected readonly contact = this.config.contact ?? [];
  protected readonly opensApart = opensApart;
  protected readonly markRatio = markRatio;
  protected readonly markUrl = markUrl;
  protected readonly pageLink = `${PAGE_LINK} py-0.5`;
  protected readonly heading = 'mb-3 font-medium text-ink-subtle';
  /** Wraps once the two do not fit side by side; gone from "lg". */
  protected readonly pair = 'flex flex-wrap gap-8 lg:contents';
  /** On a phone, beside its partner wherever both fit, sharing what is left;
   * from "md", at least half the pair less half the gap, so the second
   * columns of both pairs line up. From "lg", as wide as its longest line,
   * narrowing only when the row runs out. */
  protected readonly column = `flex-[1_1_max-content]
                               md:min-w-[calc(50%-1rem)]
                               lg:min-w-0 lg:flex-initial`;
  /** 24px, the target floor; rows are flex, so no line box adds a gap under
   * a link, and the 4px between keeps the seller lines' 28px pitch. */
  protected readonly link = `focus-box py-0.5 transition-colors
                             hover:text-accent`;

  /** The range ends this year, so nothing needs updating in January. */
  protected readonly copyright = this.buildCopyright();

  private buildCopyright(): string {
    const start = this.branding.startYear;
    // The shop's year: on New Year's Eve the server and the reader can differ.
    const now = Number(shopToday(shopTimeZone(this.config)).slice(0, 4));
    const years = now > start ? `${start}–${now}` : `${start}`;
    return fillText(this.text.footer.copyright, {
      name: this.branding.name,
      years,
    });
  }
}
