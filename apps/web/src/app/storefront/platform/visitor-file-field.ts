import { Component, computed, inject, input, model } from '@angular/core';

import {
  fillText,
  StagedVisitorFile,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
  VISITOR_FILE_MIME_TYPES,
} from '@b2b-catalog-platform/shared/platform';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { Hint } from '@b2b-catalog-platform/ui/fields/hint';
import { trash2Icon } from '@b2b-catalog-platform/ui/icons/glyphs/trash-2';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { FileSlot } from '@b2b-catalog-platform/ui/inputs/file-slot';

import { SHARED_TEXT } from '../../platform/config/shared-text';
import { STOREFRONT_TEXT } from '../../platform/config/storefront-text';
import type { StorefrontText } from '../../platform/config/storefront-text.type';
import { documentFileCaption } from '../../platform/document-file';
import { StageFailure, VisitorFilesService } from './visitor-files.service';

const MAX_MB = Math.round(VISITOR_FILE_MAX_UPLOAD_BYTES / 1024 / 1024);

/** What the shop takes, in the deployment's words: "PDF, JPEG or PNG, up to
 * 10 MB". */
function acceptedFilesText(text: StorefrontText['visitorFile']): string {
  return fillText(text.formats, { size: MAX_MB });
}

/** Why a file was not taken, in the deployment's words. */
function stageFailureText(
  text: StorefrontText['visitorFile'],
  reason: StageFailure,
): string {
  return fillText(text.refused[reason], { size: MAX_MB });
}

/**
 * One optional file a visitor sends with a form (NFR-SEC-11). Sent the moment
 * it is picked, so a refusal is told beside the field rather than after the
 * form; the form then sends the token in `file`. Never required: a form that
 * needs a file is a different field.
 */
@Component({
  selector: 'app-visitor-file-field',
  // Block, so a form's spacing between fields reaches it.
  host: { class: 'block' },
  imports: [IconButton, FieldLabel, ErrorText, FileSlot, Hint, Icon],
  template: `
    <div>
      <label uiFieldLabel [for]="controlId()">
        {{ label() }}
        <span class="font-normal text-ink-subtle">({{ optional }})</span>
      </label>
      <ui-file-slot
        [accept]="accept"
        [fileName]="file()?.fileName ?? null"
        [caption]="caption()"
        [chooseLabel]="text.choose"
        [busyLabel]="text.checking"
        [busy]="checking()"
        [controlId]="controlId()"
        [describedBy]="hintId()"
        (picked)="stage($event)"
      >
        <button
          uiIconButton
          type="button"
          [attr.aria-label]="text.remove"
          [title]="text.remove"
          (click)="file.set(null)"
        >
          <ui-icon [glyph]="trash2Icon" />
        </button>
      </ui-file-slot>
      @if (refusal(); as reason) {
        <p uiErrorText role="alert" class="mt-1">{{ refusalText(reason) }}</p>
      }
      <p uiHint class="mt-1" [id]="hintId()">{{ hint() }} {{ formats }}</p>
    </div>
  `,
})
export class VisitorFileField {
  private readonly files = inject(VisitorFilesService);
  protected readonly text = inject(STOREFRONT_TEXT).visitorFile;
  private readonly shared = inject(SHARED_TEXT);
  protected readonly optional = this.shared.optional;

  readonly label = input.required<string>();
  readonly hint = input('');
  readonly controlId = input.required<string>();

  /** The staged file, whose token the form sends. */
  readonly file = model<StagedVisitorFile | null>(null);
  /** Why the last one was refused; the form sets `file-expired` itself. */
  readonly refusal = model<StageFailure | null>(null);
  /** While the shop checks a file: the form waits for it before sending. */
  readonly checking = model(false);

  protected readonly accept = VISITOR_FILE_MIME_TYPES.join(',');
  protected readonly formats = acceptedFilesText(this.text);
  protected readonly hintId = computed(() => `${this.controlId()}-hint`);
  protected readonly trash2Icon = trash2Icon;

  protected async stage(picked: File): Promise<void> {
    this.checking.set(true);
    this.refusal.set(null);
    const result = await this.files.stage(picked);
    this.checking.set(false);
    if (typeof result === 'string') {
      this.refusal.set(result);
      return;
    }
    this.file.set(result);
  }

  protected readonly caption = computed(() => {
    const staged = this.file();
    return staged ? documentFileCaption(staged, this.shared.fileSize) : '';
  });

  protected refusalText(reason: StageFailure): string {
    return stageFailureText(this.text, reason);
  }
}
