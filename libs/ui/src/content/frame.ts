import { computed, Directive, input } from '@angular/core';

/**
 * The hairline around a photo on a white ground, or around the card one sits
 * on. A ring, painted outside the box: an inset ring is eaten by the photo's
 * antialiased corners, and a border costs a pixel of layout on each side.
 * `ring` rather than a bare shadow, so it composes with a card's hover shadow.
 */
const rest = 'ring-1 ring-edge';

/** A focus ring clears the frame's own ring, which is outside the box, by the
 * usual gap rather than touching it. */
const focus = '[--focus-offset:4px]';

/**
 * The chosen one of several, heavier as well as coloured, so it is found on a
 * page of photos that may share the colour. It grows outwards, so the photo
 * inside keeps its size. Secondary, the chosen state's colour, so it never
 * reads as the focus ring beyond it, which is primary.
 */
const selected = 'bg-secondary ring-2 ring-secondary';

const pressable = 'hover:bg-accent hover:ring-accent';

/**
 * The frame on a photo or its card. `pressable` where the framed thing is a
 * control, chosen or not.
 *
 *   <a uiFrame class="block rounded-md" …><img … /></a>
 *   <button uiFrame [selected]="i === current()" [pressable]="true">…</button>
 */
@Directive({
  selector: '[uiFrame]',
  host: { '[class]': 'classes()' },
})
export class Frame {
  readonly selected = input(false);
  readonly pressable = input(false);

  protected readonly classes = computed(
    () =>
      `${focus} ${this.selected() ? selected : rest} ${this.pressable() ? pressable : ''}`,
  );
}
