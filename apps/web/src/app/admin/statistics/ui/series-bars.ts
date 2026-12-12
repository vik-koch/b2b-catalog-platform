import { Component, computed, input } from '@angular/core';

/** One bar: what its axis label and its hover say, and its height. */
export interface SeriesBar {
  readonly label: string;
  /** On hover and in the table: the day or week and its figure. */
  readonly title: string;
  readonly value: number;
}

/**
 * One series of daily or weekly totals as bars on a shared baseline
 * (FR-ADM-24). In
 * percentages, so the chart takes its column's width with no measuring and a
 * bar's corner stays round at any width. A table carries the same figures
 * for a screen reader, which the drawing is hidden from.
 */
@Component({
  selector: 'app-series-bars',
  template: `
    <figure>
      <div class="flex gap-2">
        <!-- The scale's top, level with the dotted line. -->
        <span class="-mt-2 w-8 shrink-0 text-right text-xs/4 text-ink-subtle">
          {{ max() }}
        </span>
        <!-- min-w-0: beside the scale, a full width would overrun the row. -->
        <svg
          aria-hidden="true"
          class="h-40 min-w-0 flex-1 overflow-visible border-b
                 border-edge-strong"
        >
          <line
            x1="0"
            x2="100%"
            y1="0"
            y2="0"
            class="stroke-edge"
            stroke-dasharray="2 3"
          />
          @for (bar of drawn(); track $index) {
            <g>
              <title>{{ bar.title }}</title>
              <!-- The whole column answers the hover, not just the bar. -->
              <rect
                [attr.x]="bar.slot"
                [attr.width]="slotWidth()"
                y="0"
                height="100%"
                class="fill-transparent"
              />
              <rect
                [attr.x]="bar.x"
                [attr.width]="barWidth()"
                [attr.y]="bar.y"
                [attr.height]="bar.height"
                rx="2"
                class="fill-accent"
              />
            </g>
          }
        </svg>
      </div>
      <div class="mt-1 ml-10 flex justify-between text-xs text-ink-subtle">
        <span>{{ bars()[0]?.label }}</span>
        @if (bars().length > 1) {
          <span>{{ bars()[bars().length - 1].label }}</span>
        }
      </div>
      <table class="sr-only">
        <caption>
          {{
            caption()
          }}
        </caption>
        @for (bar of bars(); track $index) {
          <tr>
            <td>{{ bar.title }}</td>
          </tr>
        }
      </table>
    </figure>
  `,
})
export class SeriesBars {
  readonly bars = input.required<readonly SeriesBar[]>();
  readonly caption = input.required<string>();

  protected readonly max = computed(() =>
    Math.max(1, ...this.bars().map(({ value }) => value)),
  );

  private readonly slot = computed(() => 100 / Math.max(1, this.bars().length));
  protected readonly slotWidth = computed(() => `${this.slot()}%`);
  /** A fifth of each slot left open, so neighbours never touch. */
  protected readonly barWidth = computed(() => `${this.slot() * 0.8}%`);

  protected readonly drawn = computed(() =>
    this.bars().map(({ title, value }, index) => {
      const height = (value / this.max()) * 100;
      return {
        title,
        slot: `${index * this.slot()}%`,
        x: `${(index + 0.1) * this.slot()}%`,
        y: `${100 - height}%`,
        height: `${height}%`,
      };
    }),
  );
}
