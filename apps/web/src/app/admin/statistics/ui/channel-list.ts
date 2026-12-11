import { Component, computed, input } from '@angular/core';

/** One channel's line: its name, total and the sources inside it. */
export interface ChannelLine {
  readonly label: string;
  readonly count: number;
  readonly sources: readonly {
    readonly source: string;
    readonly count: number;
  }[];
}

/**
 * Channels ranked by their totals, each with a bar against the largest and
 * its sources beneath (FR-ADM-24). The number is written beside every bar, so
 * the bar only helps the eye compare.
 */
@Component({
  selector: 'app-channel-list',
  template: `
    <ul class="flex flex-col gap-4">
      @for (line of lines(); track line.label) {
        <li>
          <div class="flex justify-between gap-4 text-sm">
            <span class="font-medium">{{ line.label }}</span>
            <span class="tabular-nums">{{ line.count }}</span>
          </div>
          <div class="mt-1 h-1.5 rounded-full bg-chip">
            <div
              class="h-full rounded-full bg-accent"
              [style.width.%]="line.share"
            ></div>
          </div>
          @if (line.sources.length) {
            <ul
              class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs
                     text-ink-subtle"
            >
              @for (source of line.sources; track source.source) {
                <li>
                  {{ source.source }}
                  <span class="tabular-nums">{{ source.count }}</span>
                </li>
              }
            </ul>
          }
        </li>
      }
    </ul>
  `,
})
export class ChannelList {
  readonly channels = input.required<readonly ChannelLine[]>();

  protected readonly lines = computed(() => {
    const top = Math.max(1, ...this.channels().map(({ count }) => count));
    return this.channels().map((line) => ({
      ...line,
      share: (line.count / top) * 100,
    }));
  });
}
