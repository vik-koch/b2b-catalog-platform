import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';

import { staffCompanyDocumentPath } from '@b2b-catalog-platform/shared/admin/accounts';
import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';
import {
  fillText,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
  VISITOR_FILE_MIME_TYPES,
} from '@b2b-catalog-platform/shared/platform';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { Hint } from '@b2b-catalog-platform/ui/fields/hint';
import { externalLinkIcon } from '@b2b-catalog-platform/ui/icons/glyphs/external-link';
import { trash2Icon } from '@b2b-catalog-platform/ui/icons/glyphs/trash-2';
import { uploadIcon } from '@b2b-catalog-platform/ui/icons/glyphs/upload';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { FileSlot } from '@b2b-catalog-platform/ui/inputs/file-slot';
import {
  confirmRequest,
  ConfirmService,
} from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { documentFileCaption } from '../../../platform/document-file';
import { ADMIN_ACCOUNTS_TEXT } from '../accounts-text';
import { StaffUsersService } from './users.service';

const MAX_MB = Math.round(VISITOR_FILE_MAX_UPLOAD_BYTES / 1024 / 1024);

/**
 * A company account's own document (FR-AUTH-14), as staff keep it: opened,
 * and attached, replaced or removed on the customer's word, as the customer
 * cannot. A file goes through the same rebuild as a visitor's.
 */
@Component({
  selector: 'app-company-document-editor',
  imports: [IconButton, ErrorText, FieldLabel, FileSlot, Hint, Icon],
  template: `
    <span uiFieldLabel [id]="labelId">{{ text.label }}</span>
    <ui-file-slot
      #slot
      replaceable
      [accept]="accept"
      [fileName]="document()?.fileName ?? null"
      [caption]="caption()"
      [chooseLabel]="upload.choose"
      [busyLabel]="upload.progress"
      [busy]="busy()"
      [labelledBy]="labelId"
      (picked)="replace($event)"
    >
      <a
        uiIconButton
        [href]="openUrl()"
        target="_blank"
        rel="noopener"
        [attr.aria-label]="text.open"
        [title]="text.open"
      >
        <ui-icon [glyph]="externalLinkIcon" />
      </a>
      <button
        uiIconButton
        type="button"
        [disabled]="busy()"
        [attr.aria-label]="upload.replace"
        [title]="upload.replace"
        (click)="slot.open()"
      >
        <ui-icon [glyph]="uploadIcon" />
      </button>
      <button
        uiIconButton
        type="button"
        [disabled]="busy()"
        [attr.aria-label]="text.remove"
        [title]="text.remove"
        (click)="remove()"
      >
        <ui-icon [glyph]="trash2Icon" />
      </button>
    </ui-file-slot>
    @if (failed()) {
      <p uiErrorText role="alert" class="mt-1">{{ error }}</p>
    }
    <p uiHint class="mt-1">{{ hint }}</p>
  `,
})
export class CompanyDocumentEditor {
  private readonly users = inject(StaffUsersService);
  private readonly confirm = inject(ConfirmService);
  private readonly shared = inject(SHARED_TEXT);
  protected readonly text =
    inject(ADMIN_ACCOUNTS_TEXT).users.detail.companyDocument;
  protected readonly upload = inject(ADMIN_TEXT).upload;

  readonly userId = input.required<string>();
  /** As the account was last read. */
  readonly initial = input.required<CompanyDocument | null>();

  protected readonly document = linkedSignal(() => this.initial());
  protected readonly busy = signal(false);
  protected readonly failed = signal(false);

  protected readonly openUrl = computed(() =>
    staffCompanyDocumentPath(this.userId()),
  );
  protected readonly accept = VISITOR_FILE_MIME_TYPES.join(',');
  protected readonly labelId = 'company-document-label';
  protected readonly hint = fillText(this.text.hint, { size: MAX_MB });
  protected readonly error = fillText(this.text.error, { size: MAX_MB });
  protected readonly externalLinkIcon = externalLinkIcon;
  protected readonly trash2Icon = trash2Icon;
  protected readonly uploadIcon = uploadIcon;

  protected readonly caption = computed(() => {
    const current = this.document();
    return current ? documentFileCaption(current, this.shared.fileSize) : '';
  });

  protected async replace(picked: File): Promise<void> {
    this.busy.set(true);
    this.failed.set(false);
    try {
      this.document.set(
        await this.users.replaceCompanyDocument(this.userId(), picked),
      );
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const current = this.document();
    if (!current) return;
    const confirmed = await this.confirm.ask({
      ...confirmRequest(this.text.removeConfirm, this.shared.actions.cancel),
      message: fillText(this.text.removeConfirm.message, {
        name: current.fileName,
      }),
    });
    if (!confirmed) return;
    this.busy.set(true);
    this.failed.set(false);
    try {
      await this.users.removeCompanyDocument(this.userId());
      this.document.set(null);
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
