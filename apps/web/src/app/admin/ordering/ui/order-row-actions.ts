import { Component, computed, inject, input, output } from '@angular/core';
import { Params, RouterLink } from '@angular/router';

import { StaffOrderSummary } from '@b2b-catalog-platform/shared/admin/ordering';
import {
  allowedTransitions,
  OrderStatus,
} from '@b2b-catalog-platform/shared/core/ordering';
import { fillText } from '@b2b-catalog-platform/shared/platform';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { RovingGroup } from '@b2b-catalog-platform/ui/core/roving-group';
import { RovingItem } from '@b2b-catalog-platform/ui/core/roving-item';
import { circleCheckIcon } from '@b2b-catalog-platform/ui/icons/glyphs/circle-check';
import { circleSlashIcon } from '@b2b-catalog-platform/ui/icons/glyphs/circle-slash';
import { pencilIcon } from '@b2b-catalog-platform/ui/icons/glyphs/pencil';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { ADMIN_ORDERING_TEXT } from '../ordering-text';

/** One order's list actions, as a table cell or a card's foot. Not a pencil and
 * a bin: orders are never deleted, and a bin standing for declining would one
 * day be clicked to tidy a list. */
@Component({
  selector: 'app-order-row-actions',
  imports: [RouterLink, Icon, IconButton, RovingItem],
  // One stop in the row, the arrows between actions.
  hostDirectives: [RovingGroup],
  host: {
    class: 'flex items-center justify-end gap-2 sm:gap-1',
    role: 'toolbar',
    '[attr.aria-label]': 'toolbarAria()',
  },
  template: `
    <!-- One page; on an unanswered row the glyph is an accent check, a decision
         rather than a correction. -->
    <a
      [routerLink]="['/admin/orders', order().reference]"
      [queryParams]="returnParams()"
      uiIconButton
      uiRovingItem
      [variant]="answerable() ? 'marked' : 'default'"
      [attr.aria-label]="answerable() ? text.actions.answer : text.actions.open"
      [title]="answerable() ? text.actions.answer : text.actions.open"
    >
      <ui-icon [glyph]="answerable() ? circleCheckIcon : pencilIcon" />
    </a>

    <!-- Declined while requested, cancelled once taken on, nothing once ended.
         -->
    @if (!locked() && ending(); as ending) {
      <button
        type="button"
        uiIconButton
        uiRovingItem
        variant="danger"
        [attr.aria-label]="endingLabel()"
        [title]="endingLabel()"
        (click)="endRequested.emit({ order: order(), to: ending })"
      >
        <ui-icon [glyph]="circleSlashIcon" />
      </button>
    }
  `,
})
export class OrderRowActions {
  protected readonly circleCheckIcon = circleCheckIcon;
  protected readonly circleSlashIcon = circleSlashIcon;
  protected readonly pencilIcon = pencilIcon;
  protected readonly text = inject(ADMIN_ORDERING_TEXT).orders.detail;

  readonly order = input.required<StaffOrderSummary>();

  private readonly actions = inject(ADMIN_TEXT).actions;
  protected readonly toolbarAria = computed(() =>
    fillText(this.actions.rowActionsAria, { name: this.order().reference }),
  );
  /** So the order page returns to this list, filters and all. */
  readonly returnParams = input<Params>({});
  /** Under an external system (FR-ADM-10) only the way in stays: no decision
   * glyph, no stop. */
  readonly locked = input(false);

  readonly endRequested = output<{
    order: StaffOrderSummary;
    to: OrderStatus;
  }>();

  protected readonly unanswered = computed(
    () => this.order().status === 'requested',
  );
  protected readonly answerable = computed(
    () => this.unanswered() && !this.locked(),
  );

  /** From the shared transition table, not a status list kept here. */
  protected readonly ending = computed<OrderStatus | null>(() => {
    const moves = allowedTransitions('staff', this.order().status);
    if (this.unanswered())
      return moves.includes('declined') ? 'declined' : null;
    return moves.includes('cancelled') ? 'cancelled' : null;
  });

  protected endingLabel(): string {
    return this.ending() === 'declined'
      ? this.text.actions.decline
      : this.text.actions.cancel;
  }
}
