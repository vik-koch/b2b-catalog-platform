import { Component, input } from '@angular/core';

import { fileTextIcon } from '@b2b-catalog-platform/ui/icons/glyphs/file-text';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';

/**
 * A file a visitor sent, as one row: what it is called, what it is, and the
 * actions the caller projects. The height of an empty drop zone, so picking a
 * file moves nothing.
 *
 *   <app-visitor-file-row [fileName]="name" [caption]="'PDF · 240 kB'">
 *     <button uiIconButton …>…</button>
 *   </app-visitor-file-row>
 */
@Component({
  selector: 'app-visitor-file-row',
  imports: [Icon],
  host: {
    class: 'flex h-15.5 items-center gap-3 rounded-md border border-edge px-3',
  },
  template: `
    <ui-icon [glyph]="fileTextIcon" class="size-5 shrink-0 text-ink-subtle" />
    <span class="min-w-0 flex-1">
      <span class="block truncate text-sm">{{ fileName() }}</span>
      <span class="block text-xs text-ink-subtle">{{ caption() }}</span>
    </span>
    <span class="flex shrink-0 items-center gap-1">
      <ng-content />
    </span>
  `,
})
export class VisitorFileRow {
  readonly fileName = input.required<string>();
  readonly caption = input.required<string>();
  protected readonly fileTextIcon = fileTextIcon;
}
