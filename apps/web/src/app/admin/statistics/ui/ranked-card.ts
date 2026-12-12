import { Component, input, output } from '@angular/core';

import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { Card } from '@b2b-catalog-platform/ui/content/card';

import { RankedLine, RankedList } from './ranked-list';

/**
 * One ranked list on a card of its own (FR-ADM-24), with a way to read it
 * further while there is more; what there is to say when it is empty.
 */
@Component({
  selector: 'app-ranked-card',
  imports: [Card, Button, RankedList],
  host: { class: 'block' },
  template: `
    <section uiCard>
      <h3 class="mb-4 text-base font-medium">{{ heading() }}</h3>
      @if (lines().length) {
        <app-ranked-list [lines]="lines()" />
        @if (moreLabel(); as label) {
          <button
            uiButton
            variant="secondary"
            size="sm"
            type="button"
            class="mt-4"
            [disabled]="busy()"
            (click)="more.emit()"
          >
            {{ label }}
          </button>
        }
      } @else {
        <p class="text-sm">{{ empty() }}</p>
      }
    </section>
  `,
})
export class RankedCard {
  readonly heading = input.required<string>();
  readonly lines = input.required<readonly RankedLine[]>();
  /** Shown while the list is empty. */
  readonly empty = input.required<string>();
  /** The button's words; null at the list's end. */
  readonly moreLabel = input<string | null>(null);
  /** While a further read is under way, so a second press cannot skip one. */
  readonly busy = input(false);
  readonly more = output<void>();
}
