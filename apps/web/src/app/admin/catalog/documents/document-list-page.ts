import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  documentExpiryState,
  DocumentExpiryState,
  ProductDocument,
} from '@b2b-catalog-platform/shared/admin/catalog';
import {
  fillText,
  keptDocumentUrl,
  SEARCH_QUERY_MAX_LENGTH,
  shopTimeZone,
  shopToday,
} from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Link } from '@b2b-catalog-platform/ui/actions/link';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import {
  StatusBadge,
  StatusTone,
} from '@b2b-catalog-platform/ui/content/status-badge';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { DataGrid } from '@b2b-catalog-platform/ui/grid/data-grid';
import { GridCardTemplate } from '@b2b-catalog-platform/ui/grid/grid-card-template';
import { GridColumn } from '@b2b-catalog-platform/ui/grid/grid-column';
import { GridFilterOption } from '@b2b-catalog-platform/ui/grid/grid-filter-select';
import { GridHeader } from '@b2b-catalog-platform/ui/grid/grid-header';
import { GridRowTemplate } from '@b2b-catalog-platform/ui/grid/grid-row-template';
import { GridTitle } from '@b2b-catalog-platform/ui/grid/grid-title';
import { GridTitleLink } from '@b2b-catalog-platform/ui/grid/grid-title-link';
import { lockIcon } from '@b2b-catalog-platform/ui/icons/glyphs/lock';
import { pencilIcon } from '@b2b-catalog-platform/ui/icons/glyphs/pencil';
import { plusIcon } from '@b2b-catalog-platform/ui/icons/glyphs/plus';
import { trash2Icon } from '@b2b-catalog-platform/ui/icons/glyphs/trash-2';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { RecordRow } from '@b2b-catalog-platform/ui/lists/record-row';
import { ConfirmService } from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { AlternateLayout } from '../../../platform/alternate-layout';
import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import {
  documentFileLabel,
  documentFileSize,
  documentLinkHost,
} from '../../../platform/document-file';
import { injectEditorReturnParams } from '../../../platform/edit-mode/editor-return';
import { usePageSeo } from '../../../platform/page-seo';
import { adminCalendarDayFormat } from '../../platform/dates/admin-date';
import { GridTimestamp } from '../../platform/dates/grid-timestamp';
import { ADMIN_CATALOG_TEXT } from '../catalog-text';
import { UnpublishedCount } from '../products/unpublished-count';
import { DocumentsService } from './documents.service';

/** `due` is no state of its own: expiring and expired, the work the panel's
 * count links to. */
const STATUS_FILTERS = ['due', 'expiring', 'expired', 'valid'] as const;
type DocumentStatusFilter = (typeof STATUS_FILTERS)[number];

/**
 * Every document the shop holds (FR-DOC-01), soonest expiry first. A few dozen
 * rows, so unpaged and searched in the browser; the search still lives in the
 * URL like every other grid's.
 */
@Component({
  selector: 'app-document-list-page',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    Button,
    IconButton,
    Icon,
    Link,
    GridHeader,
    DataGrid,
    GridRowTemplate,
    GridTitle,
    GridTitleLink,
    GridCardTemplate,
    GridTimestamp,
    RecordRow,
    Skeleton,
    StatusBadge,
    UnpublishedCount,
    ErrorText,
  ],
  template: `
    <ui-grid-header
      [title]="text.page.title"
      [intro]="text.page.intro"
      [query]="term()"
      [searchMaxLength]="searchMaxLength"
      [searchLabel]="text.searchAria"
      [searchPlaceholder]="text.searchPlaceholder"
      [clearSearchLabel]="text.clearSearch"
      [filtered]="filtered()"
    >
      <a
        uiButton
        class="gap-2"
        routerLink="/admin/documents/new"
        [queryParams]="editorFrom()"
      >
        <ui-icon [glyph]="plusIcon" class="size-4" />
        {{ text.add }}
      </a>
    </ui-grid-header>

    @if (pageError()) {
      <p uiErrorText class="mb-4" role="alert">{{ pageError() }}</p>
    }

    @if (documents.error()) {
      <p class="text-ink-subtle" role="alert">{{ text.loadError }}</p>
    } @else if (rows(); as data) {
      <ui-data-grid
        gridId="documents"
        [columns]="columns()"
        [rows]="data"
        [trackBy]="byId"
        [busy]="documents.isLoading()"
        [filtered]="filtered()"
        [emptyMessage]="filtered() ? text.noResults : text.empty"
        [countLabel]="text.count"
      >
        <ng-template uiGridRow [of]="data" let-document>
          <!-- The title opens the file, or the link where there is none. -->
          <td>
            <ui-grid-title>
              <a
                uiGridTitleLink
                [href]="opens(document)"
                target="_blank"
                rel="noopener"
                [title]="document.title"
                >{{ document.title }}</a
              >
            </ui-grid-title>
          </td>
          <td class="text-ink-subtle">
            <ng-container
              [ngTemplateOutlet]="sourceLines"
              [ngTemplateOutletContext]="{ $implicit: document }"
            />
          </td>
          <td class="truncate">
            <ng-container
              [ngTemplateOutlet]="productLink"
              [ngTemplateOutletContext]="{ $implicit: document }"
            />
          </td>
          <td class="text-ink-subtle">{{ day(document.issuedAt) }}</td>
          <td class="text-ink-subtle">
            {{ day(document.expiresAt) || text.noExpiry }}
          </td>
          <td data-keep>
            <span uiStatusBadge [tone]="stateTone(document)">
              {{ stateLabel(document) }}
            </span>
          </td>
          <td class="text-ink-subtle">
            <app-grid-timestamp [value]="document.updatedAt" />
          </td>
          <td>
            <div class="flex items-center justify-end gap-2 sm:gap-1">
              <ng-container
                [ngTemplateOutlet]="actions"
                [ngTemplateOutletContext]="{ $implicit: document }"
              />
            </div>
          </td>
        </ng-template>

        <ng-template uiGridCard [of]="data" let-document>
          <ui-record-row>
            <a
              class="wrap-break-word font-medium text-ink hover:text-accent"
              [href]="opens(document)"
              target="_blank"
              rel="noopener"
              >{{ document.title }}</a
            >
            <div recordBody>
              <div class="mt-1 text-sm text-ink-subtle">
                <ng-container
                  [ngTemplateOutlet]="sourceLines"
                  [ngTemplateOutletContext]="{ $implicit: document }"
                />
              </div>
              <p class="mt-1 truncate text-sm">
                <ng-container
                  [ngTemplateOutlet]="productLink"
                  [ngTemplateOutletContext]="{ $implicit: document }"
                />
              </p>
            </div>
            <span
              recordBadge
              uiStatusBadge
              class="shrink-0"
              [tone]="stateTone(document)"
              >{{ stateLabel(document) }}</span
            >
            <span recordMeta class="flex min-w-0 items-baseline gap-1">
              <span class="truncate">
                @if (document.expiresAt) {
                  {{ text.expiresColumn }} {{ day(document.expiresAt) }}
                } @else {
                  {{ text.noExpiry }}
                }
                ·
              </span>
              <app-grid-timestamp [value]="document.updatedAt" inline />
            </span>
            <div
              recordActions
              class="flex items-center justify-end gap-2 sm:gap-1"
            >
              <ng-container
                [ngTemplateOutlet]="actions"
                [ngTemplateOutletContext]="{ $implicit: document }"
              />
            </div>
          </ui-record-row>
        </ng-template>
      </ui-data-grid>
    } @else if (showSkeleton()) {
      <ui-skeleton [lines]="6" />
    }

    <!-- One line per source, each cut short on its own: the kind always
         shows, the name gives way. -->
    <ng-template #sourceLines let-document>
      @for (source of sources(document); track source.kind) {
        <span class="flex min-w-0 items-baseline gap-2" [title]="source.name">
          <span class="shrink-0">{{ source.kind }}</span>&ngsp;
          <span class="truncate">{{ source.name }}</span>
          @if (source.kept) {
            <!-- A flex box, so the glyph is centred rather than set on the
                 text's baseline. -->
            <span class="flex shrink-0 self-center" [title]="text.kept">
              <ui-icon [glyph]="lockIcon" class="size-3.5" />
              <span class="sr-only">{{ text.kept }}</span>
            </span>
          }
        </span>
      }
    </ng-template>

    <ng-template #productLink let-document>
      @if (document.productCount) {
        <a
          uiLink
          routerLink="/admin/products"
          [queryParams]="{ documentId: document.id }"
          [title]="text.seeProducts"
        >
          {{ productCount(document) }}
        </a>
        @if (document.unpublishedProductCount) {
          ·
          <app-unpublished-count
            [count]="document.unpublishedProductCount"
            [query]="{ documentId: document.id }"
          />
        }
      } @else {
        <span class="text-ink-subtle">{{ text.noProducts }}</span>
      }
    </ng-template>

    <ng-template #actions let-document>
      <a
        uiIconButton
        [routerLink]="['/admin/documents', document.id, 'edit']"
        [queryParams]="editorFrom()"
        [attr.aria-label]="adminText.actions.edit"
        [title]="adminText.actions.edit"
      >
        <ui-icon [glyph]="pencilIcon" />
      </a>
      <button
        type="button"
        uiIconButton
        [attr.aria-label]="adminText.actions.delete"
        [title]="adminText.actions.delete"
        (click)="remove(document)"
      >
        <ui-icon [glyph]="trash2Icon" />
      </button>
    </ng-template>
  `,
})
export class DocumentListPage {
  protected readonly searchMaxLength = SEARCH_QUERY_MAX_LENGTH;
  protected readonly pencilIcon = pencilIcon;
  protected readonly plusIcon = plusIcon;
  protected readonly lockIcon = lockIcon;
  protected readonly trash2Icon = trash2Icon;
  private readonly service = inject(DocumentsService);
  private readonly confirm = inject(ConfirmService);
  protected readonly text = inject(ADMIN_CATALOG_TEXT).documents.list;
  private readonly sizes = inject(SHARED_TEXT).fileSize;
  private readonly productsText = inject(ADMIN_CATALOG_TEXT).products;
  protected readonly adminText = inject(ADMIN_TEXT);
  protected readonly actionText = inject(SHARED_TEXT).actions;
  protected readonly editorFrom = injectEditorReturnParams();

  private readonly locale = inject(DEPLOYMENT_CONFIG).locale;
  private readonly layout = inject(AlternateLayout);
  private readonly dayFormat = adminCalendarDayFormat(this.locale);

  /** An absent query parameter arrives as `undefined`, not as this default,
   * so every read goes through `term`. */
  readonly searchTerm = input('');
  protected readonly term = computed(() => this.searchTerm()?.trim() ?? '');

  /** FR-DOC-04, from the URL. */
  readonly status = input('');
  protected readonly statusFilter = computed<DocumentStatusFilter | ''>(() => {
    const value = this.status();
    return STATUS_FILTERS.includes(value as DocumentStatusFilter)
      ? (value as DocumentStatusFilter)
      : '';
  });
  protected readonly filtered = computed(
    () => !!this.term() || !!this.statusFilter(),
  );

  protected readonly documents = resource({
    loader: () => this.service.list(),
  });
  protected readonly showSkeleton = delayedLoading(this.documents.isLoading);

  protected readonly rows = computed(() => {
    const all = this.documents.value();
    if (!all) return undefined;
    const term = this.term();
    const status = this.statusFilter();
    if (!term && !status) return all;
    const found = this.layout.matches(term);
    return all.filter(
      (document) =>
        (!term ||
          found(document.title) ||
          found(document.file?.name ?? '') ||
          found(document.link ?? '')) &&
        (!status || this.matchesStatus(document, status)),
    );
  });

  private matchesStatus(
    document: ProductDocument,
    filter: DocumentStatusFilter,
  ): boolean {
    const state = this.stateOf(document);
    return filter === 'due' ? state !== 'valid' : state === filter;
  }

  protected readonly columns = computed<GridColumn[]>(() => [
    { key: 'title', label: this.text.titleColumn, minWidth: 160 },
    { key: 'file', label: this.text.fileColumn, minWidth: 140 },
    { key: 'products', label: this.text.productsColumn, minWidth: 120 },
    { key: 'issued', label: this.text.issuedColumn, minWidth: 96 },
    { key: 'expires', label: this.text.expiresColumn, minWidth: 96 },
    {
      key: 'status',
      label: this.text.statusAll,
      sortName: this.text.statusColumn,
      minWidth: 120,
      filter: {
        param: 'status',
        options: this.statusOptions,
        value: this.statusFilter(),
        label: this.text.filterStatus,
      },
    },
    { key: 'updated', label: this.text.updatedColumn, minWidth: 96 },
    // Two glyphs at 24px, with the gap and the cell's own padding.
    {
      key: 'actions',
      srLabel: this.adminText.actions.edit,
      align: 'right',
      fixedWidth: 64,
    },
  ]);

  protected readonly statusOptions: GridFilterOption[] = [
    { value: '', label: this.text.statusAll },
    { value: 'due', label: this.text.statusDue },
    { value: 'expiring', label: this.text.statusExpiring },
    { value: 'expired', label: this.text.statusExpired },
    { value: 'valid', label: this.text.statusValid },
  ];

  /** The shop's, read once, so no two rows are judged by different
   * midnights. */
  private readonly today = shopToday(shopTimeZone(inject(DEPLOYMENT_CONFIG)));

  protected stateOf(document: ProductDocument): DocumentExpiryState {
    return documentExpiryState(document.expiresAt, this.today);
  }

  private readonly stateLabels: Record<DocumentExpiryState, string> = {
    valid: this.text.statusValid,
    expiring: this.text.statusExpiring,
    expired: this.text.statusExpired,
  };

  private readonly stateTones: Record<DocumentExpiryState, StatusTone> = {
    valid: 'ok',
    expiring: 'waiting',
    expired: 'danger',
  };

  protected stateLabel(document: ProductDocument): string {
    return this.stateLabels[this.stateOf(document)];
  }

  protected stateTone(document: ProductDocument): StatusTone {
    return this.stateTones[this.stateOf(document)];
  }

  protected readonly byId = (document: ProductDocument): string => document.id;

  /** For the one action that is not a navigation: a delete. */
  protected readonly pageError = signal<string | null>(null);

  protected productCount(document: ProductDocument): string {
    return fillText(this.productsText.count, { count: document.productCount });
  }

  /** Where the title leads: the file, or the link when there is none. A kept
   * file is the API's to serve (FR-DOC-06). */
  protected opens(document: ProductDocument): string {
    if (!document.file) return document.link ?? '';
    return document.fileKept
      ? keptDocumentUrl(document.file.url)
      : document.file.url;
  }

  /** "PDF 240 kB" beside the uploaded name, "Link" beside the site: what
   * an admin recognises. */
  protected sources({
    file,
    link,
    fileKept,
    linkKept,
  }: ProductDocument): { kind: string; name: string; kept: boolean }[] {
    return [
      ...(file
        ? [
            {
              kind: `${documentFileLabel(file.contentType)} ${documentFileSize(file.byteSize, this.sizes)}`,
              name: file.name,
              kept: fileKept,
            },
          ]
        : []),
      ...(link
        ? [
            {
              kind: this.text.link,
              name: documentLinkHost(link),
              kept: linkKept,
            },
          ]
        : []),
    ];
  }

  /** Empty for a date that is not set. */

  protected day(value: string | null): string {
    return value ? this.dayFormat.format(new Date(value)) : '';
  }

  protected async remove(document: ProductDocument): Promise<void> {
    this.pageError.set(null);
    const ok = await this.confirm.ask({
      heading: this.text.deleteConfirm.heading,
      message: fillText(this.text.deleteConfirm.message, {
        name: document.title,
      }),
      confirmLabel: this.text.deleteConfirm.confirm,
      cancelLabel: this.text.deleteConfirm.cancel ?? this.actionText.cancel,
      confirmVariant: 'danger',
    });
    if (!ok) return;

    try {
      const result = await this.service.remove(document.id);
      if (!result.ok) {
        this.pageError.set(this.text.deleteError);
        return;
      }
      this.documents.reload();
    } catch {
      this.pageError.set(this.text.deleteError);
    }
  }

  constructor() {
    usePageSeo({ name: () => this.text.page.title });
  }
}
