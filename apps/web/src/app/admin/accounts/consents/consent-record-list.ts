import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConsentRecord } from '@b2b-catalog-platform/shared/admin/accounts';
import {
  CONSENT_PAGE_SLUGS,
  consentLabelParts,
} from '@b2b-catalog-platform/shared/core/site';
import { fillText, shopTimeZone } from '@b2b-catalog-platform/shared/platform';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Link } from '@b2b-catalog-platform/ui/actions/link';
import { StatusBadge } from '@b2b-catalog-platform/ui/content/status-badge';
import { RovingGroup } from '@b2b-catalog-platform/ui/core/roving-group';
import { RovingItem } from '@b2b-catalog-platform/ui/core/roving-item';
import { circleSlashIcon } from '@b2b-catalog-platform/ui/icons/glyphs/circle-slash';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { RecordRow } from '@b2b-catalog-platform/ui/lists/record-row';

import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { formatPhone } from '../../../platform/contact-fields';
import { adminMomentFormat } from '../../platform/dates/admin-date';
import { ADMIN_ACCOUNTS_TEXT } from '../accounts-text';

/** Consent records as evidence reads them, on the lookup and on an account's
 * page; only the lookup names the account. An ended record says when and how:
 * its retention runs from there. */
@Component({
  selector: 'app-consent-record-list',
  imports: [
    RovingGroup,
    RovingItem,
    RouterLink,
    Icon,
    IconButton,
    Link,
    RecordRow,
    StatusBadge,
  ],
  template: `
    <div uiRovingGroup class="divide-y divide-edge border-y border-edge">
      @for (record of records(); track record.id) {
        <div uiRovingItem class="py-3">
          <ui-record-row [stackMeta]="true">
            <span class="font-medium">{{ text.purposes[record.purpose] }}</span>
            <ng-container recordBadge>
              @if (record.withdrawal) {
                <span uiStatusBadge>{{ text.withdrawn }}</span>
              }
            </ng-container>
            <!-- The version's own wording, link marks off. -->
            <p recordBody class="mt-1 text-sm">{{ wording(record) }}</p>
            <ng-container recordMeta>
              <span>
                {{ moment(record.givenAt) }} ·
                <a
                  uiLink
                  [routerLink]="['/admin/pages', slugs[record.purpose], 'edit']"
                  >{{ version(record) }}</a
                >
              </span>
              @if (holder(record); as holder) {
                <span class="wrap-break-word">{{ holder }}</span>
              }
              @if (showAccount() && record.account; as account) {
                <span>
                  {{ text.account }}:
                  <a uiLink [routerLink]="['/admin/users', account.id]">{{
                    account.name ?? record.email
                  }}</a>
                </span>
              } @else if (!record.account && record.purpose === 'account') {
                <span>{{ text.accountGone }}</span>
              }
              @if (record.withdrawal; as withdrawal) {
                <span>{{ withdrawnLine(withdrawal) }}</span>
                @if (withdrawal.note) {
                  <span class="wrap-break-word">{{ withdrawal.note }}</span>
                }
              } @else if (record.purpose === 'account' && record.account) {
                <!-- Said, not offered: deleting the account ends it. -->
                <span>{{ text.endsWithAccount }}</span>
              }
            </ng-container>
            <ng-container recordActions>
              @if (
                withdrawable() &&
                record.purpose === 'contact' &&
                !record.withdrawal
              ) {
                <button
                  uiIconButton
                  variant="danger"
                  type="button"
                  [attr.aria-label]="text.withdraw"
                  [title]="text.withdraw"
                  (click)="withdraw.emit(record)"
                >
                  <ui-icon [glyph]="circleSlashIcon" />
                </button>
              }
            </ng-container>
          </ui-record-row>
        </div>
      }
    </div>
  `,
})
export class ConsentRecordList {
  protected readonly circleSlashIcon = circleSlashIcon;
  readonly records = input.required<readonly ConsentRecord[]>();
  /** Whether each record names its account, with a link to it. */
  readonly showAccount = input(true);
  /** Whether a contact record still held offers to enter its withdrawal. */
  readonly withdrawable = input(false);
  readonly withdraw = output<ConsentRecord>();

  protected readonly text = inject(ADMIN_ACCOUNTS_TEXT).consents;
  protected readonly slugs = CONSENT_PAGE_SLUGS;

  private readonly config = inject(DEPLOYMENT_CONFIG);
  private readonly momentFormat = adminMomentFormat(
    this.config.locale,
    shopTimeZone(this.config),
  );

  protected moment(iso: string): string {
    return this.momentFormat.format(new Date(iso));
  }

  protected version(record: ConsentRecord): string {
    return fillText(this.text.version, { version: String(record.version) });
  }

  protected wording(record: ConsentRecord): string {
    const label = record.label ?? '';
    const parts = consentLabelParts(label);
    return parts ? parts.before + parts.link + parts.after : label;
  }

  protected withdrawnLine(
    withdrawal: NonNullable<ConsentRecord['withdrawal']>,
  ): string {
    const reason = fillText(this.text.withdrawnReasons[withdrawal.reason], {
      admin: withdrawal.enteredBy ?? '',
    });
    return `${fillText(this.text.withdrawnAt, { date: this.moment(withdrawal.at) })} · ${reason}`;
  }

  /** The address or number the record was given with, as copied then. */
  protected holder(record: ConsentRecord): string {
    return [
      record.email,
      record.phone && formatPhone(record.phone, this.config.phoneInput),
    ]
      .filter(Boolean)
      .join(' · ');
  }
}
