import { Directive } from '@angular/core';

/** The link inside a `ui-grid-title`: the record's name, set for the row,
 * and its entry in the grid's run of rows, whose ring the row wears. */
@Directive({
  selector: 'a[uiGridTitleLink]',
  host: {
    'data-roving-entry': '',
    'data-card-entry': '',
    class:
      'focus-box align-middle font-medium text-ink hover:text-accent [word-spacing:normal]',
  },
})
export class GridTitleLink {}
