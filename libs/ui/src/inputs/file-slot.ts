import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

import { FileRow } from '../content/file-row';
import { delayedLoading } from '../core/delayed-loading';
import { uploadIcon } from '../icons/glyphs/upload';
import { Icon } from '../icons/icon';
import { DropZone } from './drop-zone';
import { FileTarget } from './file-target';

let nextId = 0;

/**
 * A place for one file: a drop zone while empty, the file's row once filled,
 * with the caller's actions projected into it. A file picked, dropped or
 * pasted is handed over in `picked`; what happens to it is the caller's. The
 * busy label waits a moment, so a quick upload does not flicker; the zone
 * stops taking files at once.
 *
 *   <ui-file-slot #slot accept=".pdf" [fileName]="name" [caption]="caption"
 *                 chooseLabel="Choose a file" busyLabel="Uploading…"
 *                 [busy]="uploading()" (picked)="upload($event)">
 *     <button uiIconButton (click)="slot.open()">…</button>
 *   </ui-file-slot>
 */
@Component({
  selector: 'ui-file-slot',
  imports: [DropZone, FileRow, FileTarget, Icon],
  host: { class: 'block' },
  template: `
    <input
      #picker
      type="file"
      class="hidden"
      tabindex="-1"
      aria-hidden="true"
      [accept]="accept()"
      (change)="onPicked($event)"
    />
    @if (fileName(); as name) {
      <ui-file-row
        #target="uiFileTarget"
        [attr.data-dragging]="(replaceable() && target.dragging()) || null"
        [fileName]="name"
        [caption]="showBusy() ? busyLabel() : caption()"
        [uiFileTarget]="accept()"
        [fileTargetDisabled]="!replaceable() || busy()"
        (filesReceived)="take($event[0])"
      >
        <ng-content />
      </ui-file-row>
    } @else {
      <button
        type="button"
        uiDropZone
        class="h-15.5 w-full flex-row gap-2 text-sm font-medium"
        [attr.id]="controlId()"
        [attr.aria-labelledby]="name()"
        [attr.aria-describedby]="describedBy()"
        [uiFileTarget]="accept()"
        [disabled]="busy()"
        (click)="open()"
        (filesReceived)="take($event[0])"
      >
        <ui-icon [glyph]="uploadIcon" class="size-4" />
        <span [id]="textId">{{
          showBusy() ? busyLabel() : chooseLabel()
        }}</span>
      </button>
    }
  `,
})
export class FileSlot {
  /** What it takes, as an `<input accept>` lists it. */
  readonly accept = input.required<string>();
  /** The file it holds; none draws the drop zone. */
  readonly fileName = input<string | null>(null);
  readonly caption = input('');
  readonly chooseLabel = input.required<string>();
  /** Not needed by a slot that hands its file on untouched. */
  readonly busyLabel = input('');
  readonly busy = input(false);
  /** Whether a filled slot takes a dropped or pasted file in its place. */
  readonly replaceable = input(false, { transform: booleanAttribute });
  readonly controlId = input<string>();
  readonly labelledBy = input<string>();
  readonly describedBy = input<string>();

  protected readonly textId = `file-slot-text-${nextId++}`;
  /** The field's label, then the button's own words: a name that leaves out
   * what the button says fails a voice command naming it (WCAG 2.5.3). */
  protected readonly name = computed(() =>
    [this.labelledBy(), this.textId].filter(Boolean).join(' '),
  );

  readonly picked = output<File>();

  protected readonly showBusy = delayedLoading(this.busy);
  protected readonly uploadIcon = uploadIcon;
  private readonly picker =
    viewChild.required<ElementRef<HTMLInputElement>>('picker');

  /** The system's picker, for a projected "replace" action. */
  open(): void {
    this.picker().nativeElement.click();
  }

  protected onPicked(event: Event): void {
    const picker = event.target as HTMLInputElement;
    const file = picker.files?.[0];
    // So the same file can be picked again after a refusal.
    picker.value = '';
    if (file) this.take(file);
  }

  protected take(file: File | undefined): void {
    if (file && !this.busy()) this.picked.emit(file);
  }
}
