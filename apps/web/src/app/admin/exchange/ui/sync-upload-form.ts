import { Component, computed, inject, input, output } from '@angular/core';

import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Checkbox } from '@b2b-catalog-platform/ui/choices/checkbox';
import { ChoiceCard } from '@b2b-catalog-platform/ui/choices/choice-card';
import { TickLabel } from '@b2b-catalog-platform/ui/choices/tick-label';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { uploadIcon } from '@b2b-catalog-platform/ui/icons/glyphs/upload';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { FileSlot } from '@b2b-catalog-platform/ui/inputs/file-slot';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { documentFileSize } from '../../../platform/document-file';
import { ADMIN_EXCHANGE_TEXT } from '../exchange-text';

export interface SyncUploadPresetView {
  name: string;
  title: string;
  description?: string;
}

export interface SyncUploadFlagView {
  key: string;
  label: string;
  hint?: string;
  checked: boolean;
  disabled: boolean;
}

/**
 * The first two steps of an upload, whatever its area: what the file is, then
 * the file. The intent is a preset first, with the raw flags folded away.
 */
@Component({
  selector: 'app-sync-upload-form',
  imports: [
    Button,
    Checkbox,
    ChoiceCard,
    ErrorText,
    FieldLabel,
    FileSlot,
    Icon,
    IconButton,
    TickLabel,
  ],
  template: `
    <section class="mb-8">
      <h2 class="mb-3 text-sm font-medium">{{ text.modeLabel }}</h2>
      <!-- Cards, as at checkout for a choice that reshapes what follows: each
           preset needs a sentence. -->
      <div class="space-y-2">
        @for (option of presets(); track option.name) {
          <ui-choice-card
            name="preset"
            [value]="option.name"
            [checked]="preset() === option.name"
            [title]="option.title"
            [description]="option.description"
            (chosen)="presetChosen.emit(option.name)"
          />
        }
      </div>

      <details class="mt-4">
        <summary class="cursor-pointer text-sm text-ink-subtle">
          {{ text.advanced }}
        </summary>
        <div class="mt-3 space-y-2 border-l-2 border-edge-subtle pl-4">
          @for (flag of flags(); track flag.key) {
            <label uiTickLabel>
              <input
                type="checkbox"
                uiCheckbox
                [checked]="flag.checked"
                [disabled]="flag.disabled"
                (change)="
                  flagToggled.emit({
                    key: flag.key,
                    on: $any($event.target).checked,
                  })
                "
              />
              <span>
                {{ flag.label }}
                @if (flag.hint) {
                  <span class="block text-ink-subtle">{{ flag.hint }}</span>
                }
              </span>
            </label>
          }
        </div>
      </details>
    </section>

    <section class="mb-8">
      <span uiFieldLabel [id]="fileLabelId">{{ fileLabel() }}</span>

      <ui-file-slot
        #slot
        replaceable
        accept=".csv,text/csv"
        [fileName]="file()?.name ?? null"
        [caption]="caption()"
        [chooseLabel]="upload.choose"
        [labelledBy]="fileLabelId"
        (picked)="fileChosen.emit($event)"
      >
        <button
          uiIconButton
          type="button"
          [attr.aria-label]="upload.replace"
          [title]="upload.replace"
          (click)="slot.open()"
        >
          <ui-icon [glyph]="uploadIcon" />
        </button>
      </ui-file-slot>
      <p class="mt-1 text-sm text-ink-subtle">{{ fileHint() }}</p>

      <div class="mt-4 flex items-center gap-3">
        <button
          uiButton
          type="button"
          [disabled]="!file() || previewing()"
          (click)="previewRequested.emit()"
        >
          {{ previewing() ? text.previewing : text.preview }}
        </button>
        @if (previewed()) {
          <button
            uiButton
            variant="secondary"
            type="button"
            (click)="discarded.emit()"
          >
            {{ text.discard }}
          </button>
        }
      </div>

      @if (error(); as message) {
        <p uiErrorText class="mt-3" role="alert">{{ message }}</p>
      }
    </section>
  `,
})
export class SyncUploadForm {
  protected readonly uploadIcon = uploadIcon;
  protected readonly text = inject(ADMIN_EXCHANGE_TEXT).sync;
  protected readonly upload = inject(ADMIN_TEXT).upload;
  private readonly sizes = inject(SHARED_TEXT).fileSize;
  protected readonly fileLabelId = 'sync-file-label';

  readonly presets = input.required<readonly SyncUploadPresetView[]>();
  readonly preset = input.required<string>();
  readonly flags = input.required<readonly SyncUploadFlagView[]>();
  readonly fileLabel = input.required<string>();
  readonly fileHint = input.required<string>();
  readonly file = input<File | null>(null);
  readonly previewing = input(false);
  /** Whether a preview is staged, which the discard button gives up. */
  readonly previewed = input(false);
  readonly error = input<string | null>(null);

  readonly presetChosen = output<string>();
  readonly flagToggled = output<{ key: string; on: boolean }>();
  readonly fileChosen = output<File>();
  readonly previewRequested = output<void>();
  readonly discarded = output<void>();

  /** "CSV · 12 kB": the only kind it takes. */
  protected readonly caption = computed(() => {
    const file = this.file();
    return file ? `CSV · ${documentFileSize(file.size, this.sizes)}` : '';
  });
}
