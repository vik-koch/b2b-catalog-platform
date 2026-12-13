import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Link } from '@b2b-catalog-platform/ui/actions/link';

/** One line: its name, where it leads, its total, a fact beside it and, for
 * a channel, the sources inside it with their tagged campaigns. */
export interface RankedLine {
  readonly label: string;
  /** Router commands to the page the line counts. */
  readonly link?: readonly string[];
  readonly count: number;
  readonly detail?: string;
  readonly sources?: readonly {
    readonly source: string;
    readonly count: number;
    readonly campaigns?: readonly {
      readonly campaign: string;
      readonly count: number;
    }[];
  }[];
}

/**
 * Lines ranked by their totals (channels, queries, pages), each with a bar
 * against the largest and any sources beneath (FR-ADM-24). The number is
 * written beside every bar, so the bar only helps the eye compare.
 */
@Component({
  selector: 'app-ranked-list',
  imports: [RouterLink, Link],
  template: `
    <ul class="flex flex-col gap-3">
      @for (line of shown(); track line.label) {
        <li>
          <div class="flex justify-between gap-4 text-sm">
            <!-- A query is what was typed, which may be one long word. -->
            @if (line.link) {
              <a
                uiLink
                class="min-w-0 wrap-break-word"
                [routerLink]="line.link"
              >
                {{ line.label }}
              </a>
            } @else {
              <span class="min-w-0 font-medium wrap-break-word">
                {{ line.label }}
              </span>
            }
            <span class="tabular-nums">{{ line.count }}</span>
          </div>
          <div class="mt-1 h-1.5 rounded-full bg-chip">
            <div
              class="h-full rounded-full bg-accent"
              [style.width.%]="line.share"
            ></div>
          </div>
          @if (line.detail) {
            <p class="mt-1.5 text-xs text-ink-subtle">{{ line.detail }}</p>
          }
          @if (line.sources?.length) {
            <ul
              class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs
                     text-ink-subtle"
            >
              @for (source of line.sources; track source.source) {
                <li>
                  {{ source.source }}
                  <span class="tabular-nums">{{ source.count }}</span>
                  @if (source.campaigns?.length) {
                    <span class="wrap-break-word">
                      ({{ campaignList(source.campaigns) }})
                    </span>
                  }
                </li>
              }
            </ul>
          }
        </li>
      }
    </ul>
  `,
})
export class RankedList {
  readonly lines = input.required<readonly RankedLine[]>();

  protected campaignList(
    campaigns: readonly { campaign: string; count: number }[] | undefined,
  ): string {
    return (
      (campaigns ?? [])
        // A no-break space, so a long name never wraps away from its count.
        .map(({ campaign, count }) => `${campaign}\u00a0${count}`)
        .join(', ')
    );
  }

  protected readonly shown = computed(() => {
    const top = Math.max(1, ...this.lines().map(({ count }) => count));
    return this.lines().map((line) => ({
      ...line,
      share: (line.count / top) * 100,
    }));
  });
}
