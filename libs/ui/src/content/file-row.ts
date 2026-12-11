import { Component, input } from '@angular/core';

import { fileTextIcon } from '../icons/glyphs/file-text';
import { Icon } from '../icons/icon';

/**
 * One file as a row: its name, a caption ("PDF · 240 kB") and the actions the
 * caller projects. The height of an empty `FileSlot`, so picking a file moves
 * nothing.
 *
 *   <ui-file-row [fileName]="name" [caption]="caption">
 *     <a uiIconButton …>…</a>
 *   </ui-file-row>
 */
@Component({
  selector: 'ui-file-row',
  imports: [Icon],
  host: {
    // A file held over it, where the row takes one in its place.
    class: `flex h-15.5 items-center gap-3 rounded-md border border-edge px-3
            transition-colors
            data-dragging:border-primary data-dragging:bg-primary/5`,
  },
  template: `
    <ui-icon [glyph]="fileTextIcon" class="size-5 shrink-0 text-ink-subtle" />
    <span class="min-w-0 flex-1">
      <span class="block truncate text-sm">{{ fileName() }}</span>
      <span class="block truncate text-xs text-ink-subtle">{{
        caption()
      }}</span>
    </span>
    <span class="flex shrink-0 items-center gap-1">
      <ng-content />
    </span>
  `,
})
export class FileRow {
  readonly fileName = input.required<string>();
  readonly caption = input.required<string>();
  protected readonly fileTextIcon = fileTextIcon;
}
