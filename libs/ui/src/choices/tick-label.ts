import { Directive } from '@angular/core';

const base = `flex cursor-pointer items-start gap-2 text-sm
              has-[input:disabled]:cursor-not-allowed`;

/**
 * The label around a checkbox or radio and its words, the whole row a hit
 * area, and ringed as a whole when the box has focus (ui.css). Top-aligned for words that wrap; the box inside lines up with the
 * first line by itself.
 *
 *   <label uiTickLabel>
 *     <input type="checkbox" uiCheckbox />
 *     <span>…</span>
 *   </label>
 */
@Directive({
  selector: 'label[uiTickLabel]',
  host: { class: base },
})
export class TickLabel {}
