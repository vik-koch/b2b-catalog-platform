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
  canTransition,
  ORDER_STATUS_REASON_MAX,
  OrderDetail,
} from '@b2b-catalog-platform/shared/core/ordering';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { SummaryLayout } from '@b2b-catalog-platform/ui/content/summary-layout';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import {
  confirmRequest,
  ConfirmService,
} from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { OrderReadBack } from '../../../core/ordering/ui/order-read-back';
import { OrderSummary } from '../../../core/ordering/ui/order-summary';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { usePageSeo } from '../../../platform/page-seo';
import { NotFoundView } from '../../platform/not-found-view';
import { STOREFRONT_ORDERING_TEXT } from '../ordering-text';
import { useCustomerOrderView } from './customer-order-view';
import { OrdersService } from './orders.service';
import { OrderDocumentsList } from './ui/order-documents-list';
import { OrderHeading } from './ui/order-heading';

/**
 * One of the account's own orders (FR-ACC-01). Read-only but for calling it
 * off while the shop has not started on it (FR-ORD-02).
 */
@Component({
  selector: 'app-order-detail-page',
  imports: [
    SummaryLayout,
    RouterLink,
    Button,
    NotFoundView,
    Skeleton,
    OrderDocumentsList,
    OrderReadBack,
    OrderSummary,
    OrderHeading,
    ErrorText,
  ],
  template: `
    @if (detail(); as detail) {
      <ui-summary-layout track="measure">
        <div class="max-w-xl">
          <app-order-heading [order]="detail" />

          <app-order-read-back
            class="mt-8"
            [lines]="lines()"
            [blocks]="blocks()"
          />
        </div>

        <aside summary>
          <app-order-summary
            [lineCount]="detail.lines.length"
            [subtotalMinor]="detail.totalMinor"
            [shipment]="detail.shipment"
            [taxRates]="taxRates()"
            [taxBasis]="detail.taxBasis"
          />
          @if (detail.documents.length || detail.companyDocument) {
            <app-order-documents-list
              class="mt-5"
              [documents]="detail.documents"
              [companyDocument]="detail.companyDocument"
              [by]="{ reference: detail.reference }"
            />
          }

          @if (cancellable()) {
            <button
              uiButton
              variant="dangerOutline"
              type="button"
              class="mt-5 w-full"
              [disabled]="cancelling()"
              (click)="cancel(detail)"
            >
              {{ text.cancel.action }}
            </button>
          }
          @if (cancelFailed()) {
            <p uiErrorText class="mt-3" role="alert">
              {{ text.cancel.error }}
            </p>
          }
          <a
            uiButton
            variant="secondary"
            routerLink="/account/orders"
            class="mt-5 w-full"
          >
            {{ text.backToList }}
          </a>
        </aside>
      </ui-summary-layout>
    } @else if (missing()) {
      <app-not-found-view
        [body]="text.notFound"
        backLink="/account/orders"
        [backLabel]="text.backToList"
      />
    } @else if (order.error()) {
      <p uiErrorText role="alert">{{ text.error }}</p>
      <a uiButton variant="secondary" routerLink="/account/orders" class="mt-5">
        {{ text.backToList }}
      </a>
    } @else if (showSkeleton()) {
      <ui-skeleton [lines]="6" />
    }
  `,
})
export class OrderDetailPage {
  private readonly api = inject(OrdersService);
  private readonly confirm = inject(ConfirmService);
  private readonly actionText = inject(SHARED_TEXT).actions;
  protected readonly text = inject(STOREFRONT_ORDERING_TEXT).orders.detail;

  /** Bound from the route's `:reference` segment. */
  readonly reference = input.required<string>();

  protected readonly order = resource({
    params: () => this.reference(),
    loader: ({ params }) => this.api.getMine(params),
  });
  protected readonly showSkeleton = delayedLoading(this.order.isLoading);

  /** Through `hasValue`: an errored resource throws from `value()`. */
  protected readonly detail = computed(() =>
    this.order.hasValue() ? this.order.value() : null,
  );

  /** Answered, and the answer was "no such order of yours". */
  protected readonly missing = computed(
    () => this.order.hasValue() && this.order.value() === null,
  );

  private readonly view = useCustomerOrderView(this.detail);
  protected readonly taxRates = this.view.taxRates;
  protected readonly lines = this.view.lines;
  protected readonly blocks = this.view.blocks;

  /** The table the API refuses by, so the button never offers a refused
   * move. */
  protected readonly cancellable = computed(() => {
    const detail = this.detail();
    return (
      detail !== null && canTransition('customer', detail.status, 'cancelled')
    );
  });

  protected readonly cancelling = signal(false);
  protected readonly cancelFailed = signal(false);

  /**
   * Asks for an optional reason the shop reads. A refusal means the order
   * moved on meanwhile, so it is reloaded. A paid order may still be called
   * off; the warning says this moves no money (FR-ORD-04).
   */
  protected async cancel(detail: OrderDetail): Promise<void> {
    const reason = await this.confirm.askWithReason({
      ...confirmRequest(this.text.cancelConfirm, this.actionText.cancel),
      message: fillText(this.text.cancelConfirm.message, {
        reference: detail.reference,
      }),
      warning:
        detail.paymentState === 'paid'
          ? this.text.cancelConfirm.warning
          : undefined,
      reasonLabel: this.text.cancel.reasonLabel,
      reasonMaxLength: ORDER_STATUS_REASON_MAX,
      reasonRequired: false,
    });
    if (reason === null) return;

    this.cancelling.set(true);
    this.cancelFailed.set(false);
    try {
      const cancelled = await this.api.cancelMine(
        detail.reference,
        reason || null,
      );
      this.cancelFailed.set(!cancelled);
    } finally {
      this.cancelling.set(false);
      this.order.reload();
    }
  }

  constructor() {
    usePageSeo({ name: () => this.reference() });
  }
}
