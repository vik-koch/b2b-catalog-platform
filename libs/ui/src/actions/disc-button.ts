import { Directive } from '@angular/core';

/** 24px round a 12px glyph: the floor for a target laid over another, which
 * leaves it no spacing to count on. A larger glyph makes a larger disc. */
const base = `inline-flex cursor-pointer items-center justify-center
              rounded-full bg-white p-1.5 text-ink-subtle shadow-sm ring-1
              ring-edge transition-colors select-none
              hover:text-accent
              active:text-primary-press
              disabled:cursor-not-allowed`;

/**
 * A control laid over content (a tile, a photo, a page corner): a disc with
 * a surface of its own and a size that stays put on a phone, unlike
 * IconButton. The caller sizes the glyph.
 */
@Directive({
  selector: '[uiDiscButton]',
  host: { class: base },
})
export class DiscButton {}
