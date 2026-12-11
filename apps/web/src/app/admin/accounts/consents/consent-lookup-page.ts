import {
  Component,
  computed,
  effect,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { form, hidden } from '@angular/forms/signals';
import { Router } from '@angular/router';

import {
  ConsentRecord,
  FindConsentsQuery,
} from '@b2b-catalog-platform/shared/admin/accounts';
import { CONSENT_WITHDRAWAL_NOTE_MAX } from '@b2b-catalog-platform/shared/core/site';
import { fillText, shopTimeZone } from '@b2b-catalog-platform/shared/platform';
import { Button } from '@b2b-catalog-platform/ui/actions/button';
import {
  Segmented,
  SegmentOption,
} from '@b2b-catalog-platform/ui/choices/segmented';
import { PageIntro } from '@b2b-catalog-platform/ui/content/page-intro';
import { PageTitle } from '@b2b-catalog-platform/ui/content/page-title';
import { Skeleton } from '@b2b-catalog-platform/ui/content/skeleton';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FORM_FIELDS } from '@b2b-catalog-platform/ui/fields/form-fields';
import { Input } from '@b2b-catalog-platform/ui/inputs/input';
import { PhoneInput } from '@b2b-catalog-platform/ui/inputs/phone-input';
import { ConfirmService } from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import {
  canonicalPhone,
  formatPhone,
  typedPhone,
} from '../../../platform/contact-fields';
import { completeMask, emailAddress } from '../../../platform/field-rules';
import { usePageSeo } from '../../../platform/page-seo';
import { adminDayFormat } from '../../platform/dates/admin-date';
import { ADMIN_ACCOUNTS_TEXT } from '../accounts-text';
import { ConsentRecordList } from './consent-record-list';
import { ConsentsService } from './consents.service';

type SearchBy = 'email' | 'phone';

interface ConsentSearch {
  by: SearchBy;
  email: string;
  phone: string;
}

/** The records naming an email or a phone. The search is in the URL, so a
 * result can be reloaded, shared or come back to. */
@Component({
  selector: 'app-consent-lookup-page',
  imports: [
    FORM_FIELDS,
    Button,
    Input,
    PhoneInput,
    Segmented,
    Skeleton,
    ConsentRecordList,
    PageTitle,
    ErrorText,
    PageIntro,
  ],
  template: `
    <div class="max-w-3xl">
      <h1 uiPageTitle>{{ text.page.title }}</h1>
      @if (text.page.intro; as intro) {
        <p uiPageIntro class="mt-2">{{ intro }}</p>
      }

      <form [formRoot]="form" class="mt-6 space-y-4" (submit)="search()">
        <ui-segmented
          [options]="searchOptions"
          size="md"
          [formField]="form.by"
        />
        @if (searchBy() === 'email') {
          <ui-field
            [field]="form.email"
            [label]="text.byEmail"
            controlId="email"
          >
            <input
              type="email"
              autocomplete="off"
              uiInput
              class="w-full"
              [formField]="form.email"
            />
          </ui-field>
        } @else {
          <ui-field
            [field]="form.phone"
            [label]="text.byPhone"
            controlId="phone"
          >
            <ui-phone-input
              [field]="form.phone"
              [phone]="phoneInput"
              autocomplete="off"
            />
          </ui-field>
        }
        <button uiButton type="submit">{{ text.search }}</button>
      </form>

      <div class="mt-8">
        @if (results.error()) {
          <p class="text-ink-subtle" role="alert">{{ text.loadError }}</p>
        } @else if (results.hasValue() && query(); as asked) {
          @if (withdrawError(); as message) {
            <p uiErrorText class="mb-4" role="alert">{{ message }}</p>
          }
          @if (results.value().length > 0) {
            <app-consent-record-list
              [records]="results.value()"
              [withdrawable]="true"
              (withdraw)="withdraw($event)"
            />
          } @else {
            <p class="text-ink-subtle">{{ emptyLine(asked) }}</p>
          }
        } @else if (showSkeleton()) {
          <ui-skeleton [lines]="4" />
        }
      </div>
    </div>
  `,
})
export class ConsentLookupPage {
  private readonly service = inject(ConsentsService);
  private readonly confirm = inject(ConfirmService);
  private readonly dayFormat = adminDayFormat(
    inject(DEPLOYMENT_CONFIG).locale,
    shopTimeZone(inject(DEPLOYMENT_CONFIG)),
  );
  /** Why the last withdrawal was not saved, until the next one is tried. */
  protected readonly withdrawError = signal<string | null>(null);
  private readonly router = inject(Router);
  protected readonly phoneInput = inject(DEPLOYMENT_CONFIG).phoneInput;

  protected readonly text = inject(ADMIN_ACCOUNTS_TEXT).consents;
  private readonly fields = inject(ADMIN_TEXT).fields;
  private readonly actionText = inject(SHARED_TEXT).actions;

  /** From the query string; absent is undefined. */
  readonly email = input<string | undefined>();
  readonly phone = input<string | undefined>();

  protected readonly searchOptions: SegmentOption<SearchBy>[] = [
    { value: 'email', label: this.text.byEmail },
    { value: 'phone', label: this.text.byPhone },
  ];
  private readonly model = signal<ConsentSearch>({
    by: 'email',
    email: '',
    phone: '',
  });
  protected readonly form = form(
    this.model,
    (search) => {
      // Format only; the box not shown counts for nothing.
      hidden(search.email, {
        when: ({ valueOf }) => valueOf(search.by) !== 'email',
      });
      hidden(search.phone, {
        when: ({ valueOf }) => valueOf(search.by) !== 'phone',
      });
      emailAddress(search.email, this.fields.email.invalid);
      completeMask(
        search.phone,
        this.phoneInput?.mask,
        this.fields.phone.incomplete,
      );
    },
    { name: 'consent-lookup' },
  );
  protected readonly searchBy = computed(() => this.model().by);

  /** What the address bar asks for: one of the two, never both. */
  protected readonly query = computed<FindConsentsQuery | null>(() => {
    const email = this.email()?.trim();
    if (email) return { email };
    const phone = this.phone()?.trim();
    return phone ? { phone } : null;
  });

  protected readonly results = resource({
    params: () => this.query() ?? undefined,
    loader: ({ params }) => this.service.find(params),
  });
  protected readonly showSkeleton = delayedLoading(this.results.isLoading);

  constructor() {
    usePageSeo({ name: () => this.text.page.title });
    // A linked search fills the form, so changing it starts from it.
    effect(() => {
      const query = this.query();
      if (!query) return;
      this.model.update((search) =>
        query.phone
          ? {
              ...search,
              by: 'phone',
              phone: typedPhone(query.phone, this.phoneInput),
            }
          : { ...search, by: 'email', email: query.email ?? '' },
      );
    });
  }

  protected search(): void {
    const { by, email, phone } = this.model();
    if (!(by === 'email' ? email : phone).trim()) return;
    if (this.form().invalid()) return;
    const queryParams =
      by === 'email'
        ? { email: email.trim().toLowerCase() }
        : { phone: canonicalPhone(phone, this.phoneInput) };
    void this.router.navigate([], { queryParams });
  }

  /** A withdrawal that reached the shop from outside; the note says how. */
  protected async withdraw(record: ConsentRecord): Promise<void> {
    this.withdrawError.set(null);
    const holder =
      record.email ?? formatPhone(record.phone, this.phoneInput) ?? '';
    const answer = await this.confirm.askDetailed({
      heading: this.text.withdrawConfirm.heading,
      message: fillText(this.text.withdrawConfirm.message, {
        holder,
        date: this.dayFormat.format(new Date(record.givenAt)),
      }),
      // The inquiry itself is a mail only a person can delete.
      warning: this.text.withdrawConfirm.warning,
      confirmLabel: this.text.withdrawConfirm.confirm,
      cancelLabel: this.text.withdrawConfirm.cancel ?? this.actionText.cancel,
      confirmVariant: 'danger',
      reasonLabel: this.text.withdrawNote,
      reasonMaxLength: CONSENT_WITHDRAWAL_NOTE_MAX,
      // Worth having, not worth blocking a withdrawal over.
      reasonRequired: false,
    });
    if (!answer) return;

    try {
      const result = await this.service.withdraw(
        record.id,
        answer.reason ?? '',
      );
      if (result.ok) {
        this.results.update((list) =>
          list?.map((r) => (r.id === result.record.id ? result.record : r)),
        );
        return;
      }
      this.withdrawError.set(this.text.withdrawErrors[result.code]);
      this.results.reload();
    } catch {
      this.withdrawError.set(this.text.withdrawError);
    }
  }

  protected emptyLine(query: FindConsentsQuery): string {
    const shown = query.email ?? formatPhone(query.phone, this.phoneInput);
    return fillText(this.text.empty, { query: shown });
  }
}
