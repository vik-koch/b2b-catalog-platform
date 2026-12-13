import { Directive, input } from '@angular/core';

/** An item of a `uiRovingGroup`. `current` makes it the entry until one is
 * focused: the selected segment, the pressed sort. */
@Directive({
  selector: '[uiRovingItem]',
  host: {
    'data-roving-item': '',
    '[attr.data-roving-current]': "current() ? '' : null",
  },
})
export class RovingItem {
  readonly current = input(false);
}
