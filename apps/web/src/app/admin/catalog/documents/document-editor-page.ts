import { Component, computed, forwardRef, inject, signal } from '@angular/core';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';

import {
  DOCUMENT_LINK_MAX_LENGTH,
  DocumentInput,
  LinkedProduct,
  StoredDocumentFile,
} from '@b2b-catalog-platform/shared/admin/catalog';
import {
  ACCEPTED_DOCUMENT_MIME_TYPES,
  keptDocumentUrl,
} from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Checkbox } from '@b2b-catalog-platform/ui/choices/checkbox';
import { TickLabel } from '@b2b-catalog-platform/ui/choices/tick-label';
import { PageTitle } from '@b2b-catalog-platform/ui/content/page-title';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import {
  FIELD_ATTEMPT,
  FieldAttempt,
} from '@b2b-catalog-platform/ui/fields/field-attempt';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { FORM_FIELDS } from '@b2b-catalog-platform/ui/fields/form-fields';
import { Hint } from '@b2b-catalog-platform/ui/fields/hint';
import { submitAttempt } from '@b2b-catalog-platform/ui/fields/submit-attempt';
import { externalLinkIcon } from '@b2b-catalog-platform/ui/icons/glyphs/external-link';
import { trash2Icon } from '@b2b-catalog-platform/ui/icons/glyphs/trash-2';
import { uploadIcon } from '@b2b-catalog-platform/ui/icons/glyphs/upload';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { DateInput } from '@b2b-catalog-platform/ui/inputs/date-input';
import { FileSlot } from '@b2b-catalog-platform/ui/inputs/file-slot';
import { Input } from '@b2b-catalog-platform/ui/inputs/input';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { documentFileCaption } from '../../../platform/document-file';
import { injectEditorReturn } from '../../../platform/edit-mode/editor-return';
import { filled } from '../../../platform/field-rules';
import { usePageSeo } from '../../../platform/page-seo';
import { CancelButton } from '../../platform/ui/cancel-button';
import { SaveButton } from '../../platform/ui/save-button';
import { UnsavedChanges } from '../../platform/unsaved-changes';
import { UnsavedChangesAware } from '../../platform/unsaved-changes.guard';
import { ADMIN_CATALOG_TEXT } from '../catalog-text';
import { DocumentProductsPicker } from './document-products-picker';
import { DocumentsService } from './documents.service';

interface DocumentDraft {
  title: string;
  link: string;
  /** ISO dates as the date inputs hold them; empty is no date. */
  issuedAt: string;
  expiresAt: string;
}

/**
 * A document (FR-DOC-01/02/05): file, link, title, dates and products as one
 * record with one save. A re-issued document replaces the file here and keeps
 * the row, so everything pointing at it still does. The file or the link may
 * be missing, never both.
 */
@Component({
  selector: 'app-document-editor-page',
  imports: [
    CancelButton,
    SaveButton,
    FORM_FIELDS,
    Button,
    IconButton,
    Icon,
    DateInput,
    DocumentProductsPicker,
    FieldLabel,
    FileSlot,
    Input,
    Skeleton,
    PageTitle,
    ErrorText,
    Hint,
    Checkbox,
    TickLabel,
  ],
  // No <form>: the page itself says when the form has been sent.
  providers: [
    {
      provide: FIELD_ATTEMPT,
      useExisting: forwardRef(() => DocumentEditorPage),
    },
  ],
  template: `
    <h1 uiPageTitle class="mb-4">
      {{ isNew ? text.newTitle : text.editTitle }}
    </h1>

    @if (loading()) {
      @if (showSkeleton()) {
        <ui-skeleton [lines]="4" />
      }
    } @else if (!isNew && !loaded()) {
      <p class="text-ink-subtle" role="alert">{{ text.notFound }}</p>
    } @else {
      <div class="max-w-3xl space-y-6">
        <ui-field
          [field]="form.title"
          [label]="text.title"
          [hint]="text.titleHint"
          controlId="document-title"
        >
          <input
            type="text"
            uiInput
            class="w-full"
            [placeholder]="text.titlePlaceholder"
            [formField]="form.title"
          />
        </ui-field>

        <div class="block">
          <span uiFieldLabel [id]="fileLabelId">{{ text.file }}</span>

          <ui-file-slot
            #slot
            replaceable
            [accept]="accept"
            [fileName]="file()?.name ?? null"
            [caption]="caption()"
            [chooseLabel]="adminText.upload.choose"
            [busyLabel]="adminText.upload.progress"
            [busy]="uploading()"
            [labelledBy]="fileLabelId"
            (picked)="upload($event)"
          >
            @if (file(); as stored) {
              <a
                uiIconButton
                [href]="opens(stored)"
                target="_blank"
                rel="noopener"
                [attr.aria-label]="text.open"
                [title]="text.open"
              >
                <ui-icon [glyph]="externalLinkIcon" />
              </a>
            }
            <button
              uiIconButton
              type="button"
              [disabled]="uploading()"
              [attr.aria-label]="adminText.upload.replace"
              [title]="adminText.upload.replace"
              (click)="slot.open()"
            >
              <ui-icon [glyph]="uploadIcon" />
            </button>
            <!-- The bytes go when the sweep finds nothing pointing at them. -->
            <button
              uiIconButton
              type="button"
              [disabled]="uploading()"
              [attr.aria-label]="text.removeFile"
              [title]="text.removeFile"
              (click)="file.set(null)"
            >
              <ui-icon [glyph]="trash2Icon" />
            </button>
          </ui-file-slot>
          <span uiHint class="mt-1">{{ text.fileHint }}</span>
          @if (file()) {
            <label uiTickLabel class="mt-3">
              <input
                type="checkbox"
                uiCheckbox
                [checked]="fileKept()"
                (change)="fileKept.set($any($event.target).checked)"
              />
              <span>{{ text.fileKept }}</span>
            </label>
            <span uiHint class="mt-1 pl-6">{{ text.fileKeptHint }}</span>
          }
        </div>

        <!-- No required mark: a file or a link is required, which a star on
             one of them would misstate. -->
        <ui-field
          [field]="form.link"
          [label]="text.link"
          [marker]="false"
          [hint]="text.linkHint"
          controlId="document-link"
        >
          <div class="flex items-center gap-2">
            <input
              type="url"
              inputmode="url"
              autocomplete="off"
              uiInput
              class="min-w-0 flex-1"
              [placeholder]="text.linkPlaceholder"
              [formField]="form.link"
            />
            @if (linkValid()) {
              <a
                uiIconButton
                [href]="link().trim()"
                target="_blank"
                rel="noopener"
                [attr.aria-label]="text.openLink"
                [title]="text.openLink"
              >
                <ui-icon [glyph]="externalLinkIcon" />
              </a>
            }
          </div>
        </ui-field>
        @if (link().trim()) {
          <div class="-mt-3">
            <label uiTickLabel>
              <input
                type="checkbox"
                uiCheckbox
                [checked]="linkKept()"
                (change)="linkKept.set($any($event.target).checked)"
              />
              <span>{{ text.linkKept }}</span>
            </label>
            <span uiHint class="mt-1 pl-6">{{ text.linkKeptHint }}</span>
          </div>
        }

        <div class="grid gap-6 sm:grid-cols-2">
          <ui-field
            [field]="form.issuedAt"
            [label]="text.issuedAt"
            controlId="document-issued-at"
          >
            <ui-date-input
              [field]="form.issuedAt"
              [placeholder]="text.datePlaceholder"
            />
          </ui-field>
          <ui-field
            [field]="form.expiresAt"
            [label]="text.expiresAt"
            controlId="document-expires-at"
          >
            <ui-date-input
              [field]="form.expiresAt"
              [placeholder]="text.datePlaceholder"
            />
          </ui-field>
        </div>
        <p class="text-xs text-ink-subtle">{{ text.datesHint }}</p>

        <app-document-products-picker
          [value]="products()"
          (valueChange)="products.set($event)"
        />
      </div>

      @if (error()) {
        <p uiErrorText class="mt-4" role="alert">{{ error() }}</p>
      }

      <div class="mt-6 flex max-w-3xl flex-wrap gap-3">
        <button
          uiButton
          appSaveButton
          type="button"
          [saving]="saving()"
          (click)="save()"
        >
          {{ adminText.actions.save }}
        </button>
        <button
          uiButton
          variant="secondary"
          appCancelButton
          type="button"
          (click)="cancel()"
        >
          {{ actionText.cancel }}
        </button>
      </div>
    }
  `,
})
export class DocumentEditorPage implements UnsavedChangesAware, FieldAttempt {
  protected readonly externalLinkIcon = externalLinkIcon;
  protected readonly trash2Icon = trash2Icon;
  protected readonly uploadIcon = uploadIcon;
  private readonly service = inject(DocumentsService);
  private readonly route = inject(ActivatedRoute);
  protected readonly text = inject(ADMIN_CATALOG_TEXT).documents.editor;
  private readonly sizes = inject(SHARED_TEXT).fileSize;
  protected readonly adminText = inject(ADMIN_TEXT);
  protected readonly actionText = inject(SHARED_TEXT).actions;
  protected readonly accept = ACCEPTED_DOCUMENT_MIME_TYPES.join(',');
  protected readonly fileLabelId = 'document-file-label';

  private readonly idParam = this.route.snapshot.paramMap.get('id');
  protected readonly isNew = this.idParam === null;

  protected readonly loading = signal(true);
  protected readonly showSkeleton = delayedLoading(this.loading);
  protected readonly loaded = signal(false);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly file = signal<StoredDocumentFile | null>(null);
  /** For signed-in visitors only (FR-DOC-06); sent only with its part. */
  protected readonly fileKept = signal(false);
  protected readonly linkKept = signal(false);
  /** Where the stored file is until the next save moves it: an upload is
   * open, a kept file only the API serves. */
  private readonly savedKeptUrl = signal<string | null>(null);
  protected readonly products = signal<LinkedProduct[]>([]);
  private readonly model = signal<DocumentDraft>({
    title: '',
    link: '',
    issuedAt: '',
    expiresAt: '',
  });
  protected readonly form = form(
    this.model,
    (document) => {
      filled(document.title, this.text.titleRequired);
      // The file and the link are each optional, never both missing.
      required(document.link, {
        when: () => !this.file(),
        message: this.text.fileOrLinkRequired,
      });
      maxLength(document.link, DOCUMENT_LINK_MAX_LENGTH);
      validate(document.link, ({ value }) => {
        const link = value().trim();
        return !link || isWebLink(link)
          ? undefined
          : { kind: 'link', message: this.text.linkInvalid };
      });
      validate(document.expiresAt, ({ value, valueOf }) => {
        const issued = valueOf(document.issuedAt);
        return issued && value() && value() < issued
          ? { kind: 'expiry', message: this.text.expiryBeforeIssue }
          : undefined;
      });
    },
    { name: 'document-editor' },
  );
  readonly attempted = computed(() => submitAttempt(this.form)());
  protected readonly link = computed(() => this.model().link);
  protected readonly linkValid = computed(() => isWebLink(this.link().trim()));

  private readonly unsaved = new UnsavedChanges(() => this.snapshot());
  private readonly close = injectEditorReturn();

  constructor() {
    usePageSeo({
      name: () => (this.isNew ? this.text.newTitle : this.text.editTitle),
    });
    void this.load();
  }

  hasUnsavedChanges(): boolean {
    return this.unsaved.any();
  }

  protected readonly caption = computed(() => {
    const stored = this.file();
    return stored ? documentFileCaption(stored, this.sizes) : '';
  });

  protected opens(stored: StoredDocumentFile): string {
    return stored.url === this.savedKeptUrl()
      ? keptDocumentUrl(stored.url)
      : stored.url;
  }

  private async load(): Promise<void> {
    if (this.isNew) {
      this.unsaved.loaded();
      this.loading.set(false);
      return;
    }
    const document = await this.service.get(this.idParam as string);
    if (document) {
      this.model.set({
        title: document.title,
        link: document.link ?? '',
        issuedAt: document.issuedAt ?? '',
        expiresAt: document.expiresAt ?? '',
      });
      this.file.set(document.file);
      this.fileKept.set(document.fileKept);
      this.linkKept.set(document.linkKept);
      this.savedKeptUrl.set(
        document.fileKept ? (document.file?.url ?? null) : null,
      );
      this.products.set(document.products);
      this.unsaved.loaded();
      this.loaded.set(true);
    }
    this.loading.set(false);
  }

  private snapshot(): string {
    const draft = this.model();
    return JSON.stringify({
      ...draft,
      link: draft.link.trim(),
      file: this.file(),
      fileKept: this.fileKept() && this.file() !== null,
      linkKept: this.linkKept() && draft.link.trim() !== '',
      products: this.products().map((p) => p.slug),
    });
  }

  /** On choice, not on save: a failed upload says so while the admin is still
   * at the picker, and the save stays a plain JSON write. */
  protected async upload(chosen: File): Promise<void> {
    this.uploading.set(true);
    this.error.set(null);
    try {
      this.file.set(await this.service.uploadFile(chosen));
    } catch {
      this.error.set(this.text.uploadError);
    } finally {
      this.uploading.set(false);
    }
  }

  protected async save(): Promise<void> {
    submitAttempt(this.form).set(true);
    if (this.form().invalid()) {
      this.form().errorSummary()[0]?.fieldTree().focusBoundControl();
      return;
    }
    const stored = this.file();
    const draft = this.model();
    const link = draft.link.trim() || null;
    const issuedAt = draft.issuedAt || null;
    const expiresAt = draft.expiresAt || null;

    const body: DocumentInput = {
      title: draft.title.trim(),
      file: stored,
      link,
      fileKept: this.fileKept() && stored !== null,
      linkKept: this.linkKept() && link !== null,
      issuedAt,
      expiresAt,
      productSlugs: this.products().map((p) => p.slug),
    };

    this.saving.set(true);
    this.error.set(null);
    try {
      const result = this.isNew
        ? await this.service.create(body)
        : await this.service.update(this.idParam as string, body);
      if (!result.ok) {
        this.error.set(this.text.errors[result.code]);
        return;
      }
      this.unsaved.leave();
      await this.close('/admin/documents');
    } catch {
      this.error.set(this.text.saveError);
    } finally {
      this.saving.set(false);
    }
  }

  protected cancel(): void {
    void this.close('/admin/documents');
  }
}

/** The contract's rule: an absolute http(s) URL. */

function isWebLink(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return Boolean(new URL(value).host);
  } catch {
    return false;
  }
}
