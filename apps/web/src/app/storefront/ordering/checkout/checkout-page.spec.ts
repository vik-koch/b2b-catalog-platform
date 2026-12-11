import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { Address } from '@b2b-catalog-platform/shared/core/accounts';
import {
  firstOrderDate,
  OrderSubmission,
} from '@b2b-catalog-platform/shared/core/ordering';
import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';
import { shopTimeZone, shopToday } from '@b2b-catalog-platform/shared/platform';

import { withAccounts } from '../../../core/accounts/accounts-config.fixture';
import { defaultSharedAccountsText } from '../../../core/accounts/accounts-text.fixture';
import { AddressesService } from '../../../core/accounts/addresses/addresses.service';
import { CartAddition } from '../../../core/catalog/buying/product-cart';
import { packagedPackaging } from '../../../core/catalog/product.fixture';
import { withOrdering } from '../../../core/ordering/ordering-config.fixture';
import { defaultSharedOrderingText } from '../../../core/ordering/ordering-text.fixture';
import { PageService } from '../../../core/site/page.service';
import { withSite } from '../../../core/site/site-config.fixture';
import { AuthService } from '../../../platform/auth/auth.service';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { SUGGESTIONS_ENABLED } from '../../../platform/config/suggestions-enabled';
import { provideDigitMaskFormat } from '../../../platform/contact-fields';
import { AccountService } from '../../accounts/account/account.service';
import { VisitorFilesService } from '../../platform/visitor-files.service';
import { defaultStorefrontSiteText } from '../../site/site-text.fixture';
import { CartService } from '../cart/cart.service';
import { defaultStorefrontOrderingText } from '../ordering-text.fixture';
import { OrdersService, SubmitOrderResult } from '../orders/orders.service';
import {
  CHECKOUT_DRAFT_KEY,
  CHECKOUT_DRAFT_VERSION,
  emptyDraft,
} from './checkout-draft';
import { CheckoutDraftService } from './checkout-draft.service';
import { CheckoutPage } from './checkout-page';

/** A day the form actually offers, from whenever the suite is run: a literal
 * date here would be a working weekday now and a past Saturday later. */
const wishedDate = firstOrderDate(
  shopToday(shopTimeZone(defaultDeploymentConfig)),
);

const text = defaultStorefrontOrderingText.checkout;
const names = defaultSharedOrderingText.order;
const fulfilment = defaultSharedOrderingText.fulfilment;

function addition(): CartAddition {
  return {
    slug: 'filter-roast',
    name: 'Filter Roast',
    unit: 'pack',
    pieces: 12,
    note: null,
    image: null,
    lineNoteEnabled: false,
    lineNotePrompt: null,
    pairedCount: 0,
    parts: [],
    variants: [],
    images: [],
    availability: null,
    prices: {
      piece: 1200,
      pack: 7200,
      box: 28_800,
    },
    packaging: { ...packagedPackaging },
  };
}

/** In the demo's `city` zone (postal prefix 20), which is free from €150. */
const saved: Address = {
  id: 'addr-1',
  label: 'Shop',
  street: 'Hafenstraße 12',
  street2: null,
  postalCode: '20359',
  city: 'Hamburg',
  region: null,
  country: 'DE',
  createdAt: '2026-03-01T10:00:00.000Z',
  updatedAt: '2026-03-01T10:00:00.000Z',
};

interface Options {
  config?: DeploymentConfigFile;
  addresses?: Address[];
  /** A person rather than a company, for how the party row names them. */
  person?: boolean;
  /** Overrides the company name the profile carries, whatever its type. */
  companyName?: string;
  /** Whether the cart has anything in it. */
  empty?: boolean;
  /** Whether a suggestion provider is behind it: the environment's answer,
   * not the config's. */
  suggests?: boolean;
  /** What placing the order comes to. Accepted unless a test says otherwise. */
  submit?: SubmitOrderResult;
  /** No session at all (FR-CART-03). */
  guest?: boolean;
  /** An account without a phone number: staff can create one, the order
   * contract refuses it. */
  noPhone?: boolean;
  /** The session's role. Staff do not buy; everything else assumes a customer. */
  role?: 'user' | 'manager' | 'admin';
  /** Holds the profile back until `releaseProfile` is called, so the page can
   * be read while its form is still waiting. */
  holdProfile?: boolean;
  /** The terms page is published but nobody has written it yet. */
  termsUnwritten?: boolean;
}

let releaseProfile: () => void = () => undefined;

/** Every submission the page sent, and what it was answered with. */
let sent: OrderSubmission[] = [];
let submitted = vi.fn();

/** What staging a company document answers with; set per test. */
let staged: ReturnType<typeof vi.fn<VisitorFilesService['stage']>>;

async function render(options: Options = {}) {
  sent = [];
  staged = vi.fn<VisitorFilesService['stage']>().mockResolvedValue({
    token: 'staged-token',
    fileName: 'Nordwerk.pdf',
    contentType: 'application/pdf',
    byteSize: 2048,
  });
  submitted = vi.fn(async (order: OrderSubmission) => {
    sent.push(order);
    return (
      options.submit ?? {
        ok: true,
        reference: 'CK-260827-0042',
        publicToken: 'token',
      }
    );
  });

  TestBed.configureTestingModule({
    imports: [CheckoutPage],
    providers: [
      provideDigitMaskFormat(),
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      provideUiText(),
      {
        provide: DEPLOYMENT_CONFIG,
        useValue: options.config ?? defaultDeploymentConfig,
      },
      { provide: SUGGESTIONS_ENABLED, useValue: options.suggests ?? false },
      {
        provide: AuthService,
        useValue: {
          // Resolved either way: the page waits for a real answer before it
          // draws a form, because the two shapes ask different questions.
          resolved: signal(true),
          user: signal(
            options.guest
              ? null
              : {
                  id: 'user-1',
                  email: 'alex@example.com',
                  role: options.role ?? 'user',
                },
          ),
        },
      },
      {
        provide: OrdersService,
        useValue: {
          submit: submitted,
        },
      },
      { provide: VisitorFilesService, useValue: { stage: staged } },
      {
        provide: PageService,
        useValue: {
          getPage: vi.fn(async () =>
            options.termsUnwritten
              ? null
              : {
                  version: 1,
                  title: 'Terms of sale',
                  bodyHtml: '<p>Terms.</p>',
                  consentLabel: null,
                  updatedAt: '2026-10-01T09:00:00.000Z',
                },
          ),
        },
      },
      {
        provide: AddressesService,
        useValue: {
          list: vi.fn(async () => options.addresses ?? [saved]),
          suggest: vi.fn(async () => []),
        },
      },
      {
        provide: AccountService,
        useValue: {
          getProfile: vi.fn(async () => {
            if (options.holdProfile)
              await new Promise<void>((resolve) => (releaseProfile = resolve));
            return {
              email: 'alex@example.com',
              role: 'user',
              firstName: 'Alex',
              lastName: 'Fischer',
              phone: options.noPhone ? null : '+494012345678',
              customerType: options.person ? 'person' : 'company',
              companyName:
                options.companyName ?? (options.person ? null : 'Kontor GmbH'),
              companyRegistrationId: options.person ? null : 'DE123456789',
              createdAt: '2026-02-01T10:00:00.000Z',
            };
          }),
        },
      },
    ],
  });

  if (!options.empty) TestBed.inject(CartService).add(addition());

  const fixture = TestBed.createComponent(CheckoutPage);
  // What the router outlet would do: the step is a query parameter, and in a
  // test nothing binds one. Driving the input from the navigation keeps the
  // two screens moving the way they do in a browser.
  vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(
    async (_commands, extras) => {
      const step = extras?.queryParams?.['step'] ?? undefined;
      fixture.componentRef.setInput('step', step ?? undefined);
      return true;
    },
  );
  // Twice: the first pass resolves the book and the profile, the second
  // renders what they seeded. A held profile never settles, so it is drawn
  // as it stands.
  if (options.holdProfile) {
    fixture.detectChanges();
  } else {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const el = fixture.nativeElement as HTMLElement;

  return {
    fixture,
    drafts: TestBed.inject(CheckoutDraftService),
    el,
    /** Types as a customer does, so the form's subscriptions run. Both events:
     * a date commits on change, a note as written. */
    type: (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector);
      if (!input) throw new Error(`No ${selector} on the page`);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('change'));
    },
    value: (selector: string) =>
      el.querySelector<HTMLInputElement>(selector)?.value,
    /** Leaves the field, which is when the delivery zone is re-read. */
    blur: (selector: string) => {
      el.querySelector(selector)?.dispatchEvent(
        new Event('focusout', { bubbles: true }),
      );
    },
    button: (label: string) =>
      Array.from(el.querySelectorAll('button')).find(
        (button) => button.textContent?.trim() === label,
      ),
    /** Through the form's own button on to the read-back. */
    review: async () => {
      Array.from(el.querySelectorAll('button'))
        .find((button) => button.textContent?.trim() === text.review.send)
        ?.click();
      await fixture.whenStable();
      fixture.detectChanges();
    },
    /** Picks an option through its radio, which is what the page listens to. */
    pick: (group: string, value: string) => {
      const radio = el.querySelector<HTMLInputElement>(
        `input[name="${group}"][value="${value}"]`,
      );
      if (!radio) throw new Error(`No ${value} option in ${group}`);
      radio.click();
    },
    radio: (group: string, value: string) =>
      el.querySelector<HTMLInputElement>(
        `input[name="${group}"][value="${value}"]`,
      ),
    text: () => (fixture.nativeElement as HTMLElement).textContent ?? '',
    settle: async () => {
      await fixture.whenStable();
      fixture.detectChanges();
    },
  };
}

/** A deployment that invoices no address of its own (FR-CART-07). */
const noBillingAddress = withOrdering({ billingAddressEnabled: false });

function withPickupPoints(count: number): DeploymentConfigFile {
  const locations = (
    defaultDeploymentConfig.ordering.pickup?.locations ?? []
  ).slice(0, count);
  return withOrdering({ pickup: locations.length ? { locations } : undefined });
}

/** Whether the compact address form asks for the postcode. Folded away the
 * field is still there, off-screen for autofill, so its presence tells
 * nothing. */
const postcodeShown = (el: HTMLElement): boolean =>
  el.querySelector('[id$="-postalCode"]')?.getAttribute('tabindex') !== '-1';

describe('CheckoutPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  describe('fulfilment', () => {
    it('has nothing to order with an empty cart', async () => {
      const page = await render({ empty: true });

      expect(page.text()).toContain(text.emptyCart);
      expect(page.text()).not.toContain(text.fulfilment.heading);
    });

    it('asks for a collection point only once pickup is chosen', async () => {
      const page = await render();

      expect(page.text()).toContain(fulfilment.delivery);
      expect(page.text()).not.toContain(text.fulfilment.pickupHeading);

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();

      expect(page.text()).toContain(text.fulfilment.pickupHeading);
      for (const point of defaultDeploymentConfig.ordering.pickup?.locations ??
        []) {
        expect(page.text()).toContain(point.name);
        expect(page.text()).toContain(point.address);
      }
    });

    // A list of one is no question, and a draft may arrive on pickup from an
    // earlier visit, skipping the click.
    it('answers a single collection point itself, however pickup was reached', async () => {
      const only = withPickupPoints(1);
      const key = only.ordering.pickup?.locations[0].key;

      const clicked = await render({ config: only });
      clicked.pick('fulfilment', 'pickup');
      await clicked.settle();
      expect(clicked.drafts.draft().pickupLocationKey).toBe(key);

      TestBed.resetTestingModule();
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          version: CHECKOUT_DRAFT_VERSION,
          draft: { ...emptyDraft(), fulfilmentMethod: 'pickup' },
        }),
      );
      const restored = await render({ config: only });
      expect(restored.drafts.draft().pickupLocationKey).toBe(key);
    });

    // Two points is a real question, so nothing is chosen, and the refusal is
    // all the feedback.
    it('says which answer is missing when several points go unchosen', async () => {
      const page = await render();

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();
      expect(page.drafts.draft().pickupLocationKey).toBeNull();
      expect(page.text()).not.toContain(text.fulfilment.pickupRequired);

      await page.review();

      expect(page.text()).toContain(text.errors.incomplete);
      // The generic error says the form is marked; this is that marking.
      expect(page.text()).toContain(text.fulfilment.pickupRequired);
    });

    it('takes the message back once a point is chosen', async () => {
      const page = await render();
      const key =
        defaultDeploymentConfig.ordering.pickup?.locations[0].key ?? '';

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();
      await page.review();
      expect(page.text()).toContain(text.fulfilment.pickupRequired);

      page.drafts.patch({ pickupLocationKey: key });
      await page.settle();

      expect(page.text()).not.toContain(text.fulfilment.pickupRequired);
    });

    it('offers no pickup where the deployment has no collection points', async () => {
      const page = await render({ config: withPickupPoints(0) });

      expect(page.text()).toContain(fulfilment.delivery);
      expect(page.text()).not.toContain(fulfilment.pickup);
    });
  });

  describe('while the form is loading', () => {
    /*
     * Stacked under the form, a summary drawn before it stood under the
     * heading and was pushed down the moment the form arrived. It keeps its
     * place hidden instead; beside the form it is shown throughout.
     */
    it('keeps the summary hidden until the form is drawn', async () => {
      const page = await render({ holdProfile: true });
      // The layout holds the card's column, not the card itself.
      const aside = page.el.querySelector('aside')?.parentElement;

      expect(aside?.classList).toContain('invisible');

      releaseProfile();
      await page.settle();
      await page.settle();

      expect(aside?.classList).not.toContain('invisible');
      expect(page.text()).toContain('Kontor GmbH');
    });
  });

  describe('a shop that sells to one kind of customer (FR-AUTH-13)', () => {
    const companiesOnly = withAccounts({ customerTypes: ['company'] });

    it('asks a guest for the company straight away, and invoices it', async () => {
      const page = await render({ guest: true, config: companiesOnly });

      expect(page.radio('party-kind', 'person')).toBeNull();
      expect(page.radio('party-kind', 'company')).toBeNull();
      expect(page.drafts.draft().party).toBe('company');
      expect(page.el.querySelector('#party-companyName')).not.toBeNull();
      expect(page.el.querySelector('#party-companyId')).not.toBeNull();
      expect(page.drafts.draft().paymentMethod).toBe('bank-transfer');
    });

    it('still offers a company account its own party', async () => {
      const page = await render({ config: companiesOnly });

      expect(page.radio('party', 'account')).not.toBeNull();
      expect(page.drafts.draft().party).toBe('account');
    });

    it('asks an account registered as a person which company to invoice', async () => {
      const page = await render({ person: true, config: companiesOnly });

      expect(page.radio('party', 'account')).toBeNull();
      expect(page.drafts.draft().party).toBe('company');
      expect(page.el.querySelector('#party-companyId')).not.toBeNull();
      expect(page.el.querySelector('#party-personName')).toBeNull();
    });

    it('asks a persons-only shop’s customer for a name alone when invoicing somebody else', async () => {
      const page = await render({
        person: true,
        config: withAccounts({ customerTypes: ['person'] }),
      });

      page.pick('party', 'other');
      await page.settle();

      expect(page.radio('party-kind', 'company')).toBeNull();
      expect(page.drafts.draft().party).toBe('person');
      expect(page.el.querySelector('#party-personName')).not.toBeNull();
    });
  });

  describe('the party being invoiced', () => {
    it('names the account by its company', async () => {
      const page = await render();

      expect(page.text()).toContain('Kontor GmbH');
      expect(page.text()).toContain(text.party.other);
      expect(page.text()).not.toContain(text.party.otherNotice);
    });

    it('names a private customer by their own name', async () => {
      const page = await render({ person: true });

      expect(page.text()).toContain('Fischer Alex');
    });

    it('names them by the type they registered as, not by what is filled in', async () => {
      // A private customer who once gave a company name is still invoiced by
      // name: the type is the answer, not whichever field is not empty.
      const page = await render({ person: true, companyName: 'Kontor GmbH' });

      expect(page.text()).toContain('Fischer Alex');
      expect(page.text()).not.toContain('Kontor GmbH');
    });

    it('asks a person for a name alone', async () => {
      const page = await render();

      page.drafts.patch({ party: 'person' });
      await page.settle();

      expect(page.text()).toContain(text.party.otherNotice);
      expect(page.el.querySelector('#party-personName')).not.toBeNull();
      // No registration number: a private party has none, and an optional
      // field beside a required one asked neither question clearly.
      expect(page.el.querySelector('#party-companyId')).toBeNull();
    });

    it('asks a company for a name and a number, both required', async () => {
      const page = await render();

      page.drafts.patch({ party: 'company' });
      await page.settle();

      expect(page.el.querySelector('#party-companyName')).not.toBeNull();
      expect(page.el.querySelector('#party-companyId')).not.toBeNull();
    });

    it('keeps the kind of party chosen when the option is left and returned to', async () => {
      const page = await render();

      page.pick('party', 'other');
      await page.settle();
      page.pick('party-kind', 'company');
      await page.settle();
      expect(page.drafts.draft().party).toBe('company');

      page.pick('party', 'account');
      await page.settle();
      page.pick('party', 'other');
      await page.settle();

      // Back on the company half, not reset to the first of the two.
      expect(page.drafts.draft().party).toBe('company');
      expect(page.el.querySelector('#party-companyId')).not.toBeNull();
    });

    it('does not carry a person’s name into the company field', async () => {
      const page = await render();

      page.drafts.patch({ party: 'person' });
      await page.settle();
      page.type('#party-personName', 'Fischer Alex');
      // The draft follows the form on the next render, not inside the event.
      await page.settle();
      expect(page.drafts.draft().otherPartyName).toBe('Fischer Alex');

      page.pick('party-kind', 'company');
      await page.settle();

      expect(page.value('#party-companyName')).toBe('');
      expect(page.drafts.draft().otherPartyName).toBeNull();
    });
  });

  describe('addresses', () => {
    it('offers the book and starts on its first row', async () => {
      const page = await render();

      expect(page.text()).toContain(text.addresses.deliveryHeading);
      expect(page.text()).toContain('Shop');
      expect(page.drafts.draft().deliveryAddressId).toBe(saved.id);
    });

    it('reveals the fields for an address that is not in the book', async () => {
      const page = await render();

      page.drafts.patch({ deliveryAddressId: null });
      await page.settle();

      expect(
        page.el.querySelector('input[autocomplete="street-address"]'),
      ).not.toBeNull();
      expect(page.text()).toContain(text.addresses.saveToBook);
    });

    it('asks for the street alone where a provider can fill the rest', async () => {
      const page = await render({ suggests: true });

      page.drafts.patch({ deliveryAddressId: null });
      await page.settle();

      expect(
        page.el.querySelector('input[autocomplete="street-address"]'),
      ).not.toBeNull();
      expect(postcodeShown(page.el)).toBe(false);
      // The way out is on screen from the start, not after a provider fails.
      expect(page.text()).toContain(
        defaultSharedAccountsText.address.enterManually,
      );
    });

    it('reads back the parts the street line does not say', async () => {
      // An address already in the draft is the same case a picked suggestion
      // leaves behind: the folded-away fields are filled, and the customer is
      // the only one who can say they are wrong.
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          version: CHECKOUT_DRAFT_VERSION,
          draft: {
            ...emptyDraft(),
            newDeliveryAddress: {
              label: null,
              street: 'Hafenstraße 12',
              street2: null,
              postalCode: '20359',
              city: 'Hamburg',
              region: null,
              country: 'DE',
            },
          },
        }),
      );
      const page = await render({ suggests: true, addresses: [] });

      expect(postcodeShown(page.el)).toBe(false);
      expect(page.text()).toContain('20359 Hamburg');
    });

    it('opens the rest when the street was typed and nothing resolved', async () => {
      const page = await render({ suggests: true, addresses: [] });

      expect(postcodeShown(page.el)).toBe(false);

      page.type('input[autocomplete="street-address"]', 'Hafenstraße 12');
      page.blur('input[autocomplete="street-address"]');
      await page.settle();

      // No postcode behind the street line, so the fields it was folding away
      // are the ones the customer now has to fill.
      expect(postcodeShown(page.el)).toBe(true);
    });

    it('opens the rest when the order is sent with the address unfinished', async () => {
      const page = await render({ suggests: true, addresses: [] });

      await page.review();

      expect(postcodeShown(page.el)).toBe(true);
      expect(page.text()).toContain(text.errors.incomplete);
    });

    it('asks for every field where there is no provider', async () => {
      const page = await render();

      page.drafts.patch({ deliveryAddressId: null });
      await page.settle();

      expect(postcodeShown(page.el)).toBe(true);
      expect(page.text()).not.toContain(
        defaultSharedAccountsText.address.enterManually,
      );
    });

    it('asks for a billing address only once it differs from delivery', async () => {
      const page = await render();

      expect(page.text()).toContain(text.addresses.sameAsDelivery);
      expect(page.text()).not.toContain(text.addresses.billingHeading);

      page.drafts.patch({ billingSameAsDelivery: false });
      await page.settle();

      expect(page.text()).toContain(text.addresses.billingHeading);
    });

    it('asks for a billing address on pickup, and no delivery one', async () => {
      const page = await render();

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();

      expect(page.text()).toContain(text.addresses.billingOnlyHeading);
      expect(page.text()).not.toContain(text.addresses.deliveryHeading);
    });

    // FR-CART-07: where a deployment invoices no address of its own, a
    // delivery gives the one address it needs and a collected order none.
    it('offers no invoice address where the deployment invoices none', async () => {
      const page = await render({ config: noBillingAddress });

      expect(page.text()).toContain(text.addresses.deliveryHeading);
      expect(page.text()).not.toContain(text.addresses.sameAsDelivery);
      expect(page.text()).not.toContain(text.addresses.billingHeading);
    });

    it('asks a collected order for no address at all', async () => {
      const page = await render({ config: noBillingAddress });

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();

      expect(page.text()).not.toContain(text.addresses.billingOnlyHeading);
      expect(page.text()).not.toContain(text.addresses.deliveryHeading);
      expect(page.el.querySelector('[id$="-postalCode"]')).toBeNull();
    });

    it('sends no invoice address, and says nothing about one', async () => {
      const page = await render({ config: noBillingAddress });

      await page.review();
      expect(page.text()).not.toContain(
        defaultSharedOrderingText.orderBlocks.billingSame,
      );

      page.button(text.submit)?.click();
      await page.settle();

      expect(sent).toHaveLength(1);
      expect(sent[0].billingAddress).toBeNull();
      expect(sent[0].deliveryAddress).toMatchObject({ postalCode: '20359' });
    });

    it('is the fields alone where there is nothing saved to choose from', async () => {
      const page = await render({ addresses: [] });

      // No list, so no option to tick and nothing to say about an empty book.
      expect(page.text()).not.toContain(text.addresses.addNew);
      expect(postcodeShown(page.el)).toBe(true);
      expect(page.drafts.draft().deliveryAddressId).toBeNull();
    });
  });

  describe('when it is wanted, how it is paid and anything else', () => {
    it('asks for a date in the words of the chosen fulfilment', async () => {
      const page = await render();

      expect(page.text()).toContain(names.preferredDelivery);

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();

      expect(page.text()).toContain(names.preferredPickup);
      expect(page.text()).not.toContain(names.preferredDelivery);
    });

    it('keeps the wished date and the note in the draft', async () => {
      const page = await render();

      page.type('#preferred-date', wishedDate);
      page.type('#order-note', 'Ring the bell at the back gate.');

      expect(page.drafts.draft().preferredDate).toBe(wishedDate);
      expect(page.drafts.draft().customerNote).toBe(
        'Ring the bell at the back gate.',
      );
    });

    // Two rules the picker can only draw half of, so the field says both and
    // refuses what it is given anyway (`order-dates`).
    it('offers nothing before the next working day', async () => {
      const page = await render();

      expect(page.value('#preferred-date')).toBe('');
      expect(
        page.el.querySelector<HTMLInputElement>('#preferred-date')?.min,
      ).toBe(wishedDate);
      expect(page.text()).toContain(text.timing.deliveryHint);
    });

    it('will not send a day the shop does not work', async () => {
      const page = await render();

      // The Saturday of the week the field's floor falls in.
      const floor = new Date(`${wishedDate}T00:00:00Z`);
      floor.setUTCDate(floor.getUTCDate() + ((6 - floor.getUTCDay() + 7) % 7));
      page.type('#preferred-date', floor.toISOString().slice(0, 10));
      await page.settle();

      expect(page.text()).toContain(text.timing.unavailable);

      await page.review();
      expect(page.text()).not.toContain(text.review.title);
    });

    // A draft outlives the day it was written on, so the date in it can have
    // gone stale while the tab was closed.
    it('drops a stale date out of a restored draft', async () => {
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          version: CHECKOUT_DRAFT_VERSION,
          draft: { ...emptyDraft(), preferredDate: '2020-01-04' },
        }),
      );
      const page = await render();

      expect(page.drafts.draft().preferredDate).toBeNull();
      expect(page.value('#preferred-date')).toBe('');
    });

    it('says when cash is handed over, in the words of the fulfilment', async () => {
      // A private customer: cash is not offered to a company at all.
      const page = await render({ person: true });

      expect(page.text()).toContain(text.payment.cashDeliveryDescription);

      page.drafts.patch({ fulfilmentMethod: 'pickup' });
      await page.settle();

      expect(page.text()).toContain(text.payment.cashPickupDescription);
    });

    it('offers cash and bank transfer, and never card', async () => {
      const page = await render({ person: true });

      expect(page.text()).toContain(names.paymentMethods.cash);
      expect(page.text()).toContain(names.paymentMethods.transfer);
      expect(page.radio('payment', 'card-later')).toBeNull();
      expect(page.drafts.draft().paymentMethod).toBe('cash');
    });

    // The mirror of the transfer rule (FR-CART-04): a company is invoiced or
    // pays by card, so cash is greyed with its reason rather than dropped.
    it('says why a company cannot pay cash, rather than hiding it', async () => {
      const page = await render();

      expect(page.radio('payment', 'cash')?.disabled).toBe(true);
      expect(page.text()).toContain(text.payment.cashPersonOnly);
      expect(page.text()).not.toContain(text.payment.cashDeliveryDescription);
      expect(page.drafts.draft().paymentMethod).toBe('bank-transfer');
    });

    it('lets a company account pay by transfer', async () => {
      const page = await render();

      expect(page.radio('payment', 'bank-transfer')?.disabled).toBe(false);
      expect(page.drafts.draft().paymentMethod).toBe('bank-transfer');
    });

    it('says why a private customer cannot, rather than hiding it', async () => {
      const page = await render({ person: true });

      expect(page.radio('payment', 'bank-transfer')?.disabled).toBe(true);
      expect(page.text()).toContain(text.payment.transferCompanyOnly);
      expect(page.text()).not.toContain(text.payment.transferDescription);
    });

    it('falls back to cash when the party stops being a company', async () => {
      const page = await render();

      expect(page.drafts.draft().paymentMethod).toBe('bank-transfer');

      page.pick('party', 'other');
      await page.settle();

      expect(page.drafts.draft().paymentMethod).toBe('cash');
    });
  });

  describe('the delivery area', () => {
    it('names the zone the chosen address falls in, and what it needs to be free', async () => {
      const page = await render();

      // Hamburg 20359 is the demo's city zone, free from €150; the cart holds
      // two packs at €72.
      expect(page.text()).toContain('Hamburg city');
      expect(page.text()).toContain(
        text.zone.shortOf.replace('{amount}', '6,00 €'),
      );
    });

    it('says nothing at all before there is a postcode to resolve on', async () => {
      const page = await render({ addresses: [] });

      expect(page.text()).not.toContain('Hamburg city');
      expect(page.text()).not.toContain(text.zone.unknown);
    });

    it('waits for the field to be left before resolving anything', async () => {
      const page = await render({ addresses: [] });

      page.type('[id$="-postalCode"]', '20359');
      await page.settle();
      // Half a postcode resolves to whatever zone starts with those digits;
      // the hint says nothing until the customer has finished with the field.
      expect(page.text()).not.toContain('Hamburg city');

      page.blur('[id$="-postalCode"]');
      await page.settle();

      expect(page.text()).toContain('Hamburg city');
    });

    it('says so where the deployment does not deliver', async () => {
      const page = await render({ addresses: [] });

      // 99999 falls past every configured range into the demo's catch-all,
      // which is an area it does not drive to.
      page.type('[id$="-postalCode"]', '99999');
      page.blur('[id$="-postalCode"]');
      await page.settle();

      expect(page.text()).toContain(text.zone.noDelivery);
    });
  });

  describe('a guest (FR-CART-03)', () => {
    it('asks for the contact details an account would have answered', async () => {
      const page = await render({ guest: true });

      expect(page.text()).toContain(text.contact.heading);
      expect(page.el.querySelector('#contact-name')).not.toBeNull();
      // The party and the contact are one answer for a private person, so the
      // name is asked once and there is no second field for it.
      expect(page.el.querySelector('#party-personName')).toBeNull();
      expect(page.el.querySelector('#contact-email')).not.toBeNull();
      expect(page.el.querySelector('#contact-phone')).not.toBeNull();
    });

    it('offers signing in rather than demanding it', async () => {
      const page = await render({ guest: true });

      expect(page.text()).toContain(text.signInPrompt);
      // The form is right there: the offer sits beside it, not in front.
      expect(page.text()).toContain(text.fulfilment.heading);
    });

    it('never asks a guest which of their accounts to invoice', async () => {
      const page = await render({ guest: true });

      // No account, so no first option and no list: only the kind of party.
      expect(page.radio('party', 'account')).toBeNull();
      expect(page.radio('party-kind', 'person')).not.toBeNull();
      expect(page.drafts.draft().party).toBe('person');
      // And no agreed prices to be told this order is not getting.
      expect(page.text()).not.toContain(text.party.otherNotice);
    });

    it('types its own address, with nothing to save it to', async () => {
      const page = await render({ guest: true });

      expect(postcodeShown(page.el)).toBe(true);
      expect(page.text()).not.toContain(text.addresses.saveToBook);
    });

    it('sends the contact it was given and names the party itself', async () => {
      const page = await render({ guest: true });

      page.type('#contact-name', 'Ada Lovelace');
      page.type('#contact-email', 'ada@example.com');
      page.type('#contact-phone', '4012345678');
      page.type('input[autocomplete="street-address"]', 'Hafenstraße 12');
      page.type('[id$="-postalCode"]', '20359');
      page.type('[id$="-city"]', 'Hamburg');
      await page.settle();

      await page.review();
      page.button(text.submit)?.click();
      await page.settle();

      expect(sent).toHaveLength(1);
      expect(sent[0].contact).toMatchObject({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      });
      // Never null for a guest: there is no account for the server to read.
      expect(sent[0].party).toMatchObject({
        name: 'Ada Lovelace',
        registrationId: null,
      });
    });

    // A domain without a TLD passes Angular's email validator and fails the
    // contract, so the form applies the contract's rule.
    it('holds the email to the same rule sign-up does', async () => {
      const page = await render({ guest: true });

      page.type('#contact-name', 'Ada Lovelace');
      page.type('#contact-email', 'ada@example');
      page.type('#contact-phone', '4012345678');
      page.type('input[autocomplete="street-address"]', 'Hafenstraße 12');
      page.type('[id$="-postalCode"]', '20359');
      page.type('[id$="-city"]', 'Hamburg');
      await page.settle();

      await page.review();

      expect(page.text()).not.toContain(text.review.title);
      expect(page.text()).toContain(defaultSharedText.fields.email.invalid);
    });

    it('asks a company for its own name and a person to ring', async () => {
      const page = await render({ guest: true });

      page.pick('party-kind', 'company');
      await page.settle();

      expect(page.el.querySelector('#party-companyName')).not.toBeNull();
      expect(page.el.querySelector('#party-companyId')).not.toBeNull();
      // Still asked who to ring: a company is the party, somebody at it is the
      // contact, and those are two answers rather than one.
      expect(page.el.querySelector('#contact-name')).not.toBeNull();
    });

    it('stops asking for a company once the party is a person again', async () => {
      const page = await render({ guest: true });

      page.pick('party-kind', 'company');
      await page.settle();
      page.pick('party-kind', 'person');
      await page.settle();

      page.type('#contact-name', 'Ada Lovelace');
      page.type('#contact-email', 'ada@example.com');
      page.type('#contact-phone', '4012345678');
      page.type('input[autocomplete="street-address"]', 'Hafenstraße 12');
      page.type('[id$="-postalCode"]', '20359');
      page.type('[id$="-city"]', 'Hamburg');
      await page.settle();

      await page.review();

      // Nothing about a company is asked of a private party, so nothing about
      // one can hold the form back.
      expect(page.text()).toContain(text.review.title);
    });

    it('drops an address the draft names but this visitor cannot see', async () => {
      // A draft written while signed in, read after signing out: the row it
      // names is nobody's now. Silently unbuildable, and no field to blame.
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          version: CHECKOUT_DRAFT_VERSION,
          draft: { ...emptyDraft(), deliveryAddressId: saved.id },
        }),
      );
      const page = await render({ guest: true });

      expect(page.drafts.draft().deliveryAddressId).toBeNull();
      expect(postcodeShown(page.el)).toBe(true);
    });

    it('drops a submission whose honeypot was filled', async () => {
      const page = await render({ guest: true });

      page.type('#contact-name', 'Ada Lovelace');
      page.type('#contact-email', 'ada@example.com');
      page.type('#contact-phone', '4012345678');
      page.type('input[autocomplete="street-address"]', 'Hafenstraße 12');
      page.type('[id$="-postalCode"]', '20359');
      page.type('[id$="-city"]', 'Hamburg');
      page.type('#checkout-website', 'https://example.com');
      await page.settle();

      await page.review();

      expect(page.text()).not.toContain(text.review.title);
      expect(submitted).not.toHaveBeenCalled();
    });
  });

  describe('the read-back before it is sent', () => {
    it('reads the order back rather than sending it', async () => {
      const page = await render();

      page.drafts.patch({ customerNote: 'Ring the bell at the back gate.' });
      await page.review();

      expect(submitted).not.toHaveBeenCalled();
      expect(page.text()).toContain(text.review.title);
      // The lines, and the answers in the order they were asked for.
      expect(page.text()).toContain('Filter Roast');
      expect(page.text()).toContain(fulfilment.delivery);
      expect(page.text()).toContain('Hafenstraße 12');
      expect(page.text()).toContain(
        defaultSharedOrderingText.orderBlocks.billingSame,
      );
      expect(page.text()).toContain(names.preferredDelivery);
      expect(page.text()).toContain(
        defaultSharedOrderingText.orderBlocks.whenAny,
      );
      // The unit it was bought in, and what that comes to in pieces.
      expect(page.text()).toContain('2 pk (12 pcs)');
      expect(page.text()).toContain(names.paymentMethods.transfer);
      expect(page.text()).toContain('Ring the bell at the back gate.');
      // Nothing to edit here: the form is one click back.
      expect(page.el.querySelector('#order-note')).toBeNull();
    });

    it('stays on the form while an answer is missing', async () => {
      const page = await render();

      page.pick('party', 'other');
      await page.settle();
      page.pick('party-kind', 'company');
      await page.settle();
      await page.review();

      expect(page.text()).not.toContain(text.review.title);
      expect(page.text()).toContain(text.errors.incomplete);
    });

    it('goes back to the form with everything still answered', async () => {
      const page = await render();

      page.drafts.patch({ customerNote: 'Ring the bell at the back gate.' });
      await page.review();
      page.button(text.review.back)?.click();
      await page.settle();

      expect(page.text()).toContain(text.fulfilment.heading);
      expect(page.value('#order-note')).toBe('Ring the bell at the back gate.');
    });

    // NFR-LEGAL-10: sending is the acceptance, so it is said at the button
    // and there is no box to tick.
    it('says at the button that sending accepts the terms', async () => {
      const page = await render();

      await page.review();

      const link = page.el.querySelector('a[href="/terms"]');
      expect(link?.textContent?.trim()).toBe(
        defaultStorefrontSiteText.termsNotice.link,
      );
      expect(page.text()).toContain(defaultStorefrontSiteText.termsNotice.text);
      expect(page.el.querySelector('input[type="checkbox"]')).toBeNull();
    });

    // The order records no version then, so it accepts none, and saying it
    // did would point at an empty page.
    it('says nothing of terms nobody has written yet', async () => {
      const page = await render({ termsUnwritten: true });

      await page.review();

      expect(page.text()).toContain(text.review.title);
      expect(page.text()).not.toContain(
        defaultStorefrontSiteText.termsNotice.text,
      );
    });

    it('says nothing of terms a deployment does not publish', async () => {
      const { pages } = defaultDeploymentConfig.site;
      const config = withSite({
        pages: {
          ...pages,
          published: pages.published.filter((slug) => slug !== 'terms'),
          footerNav: pages.footerNav.filter((slug) => slug !== 'terms'),
        },
      });
      const page = await render({ config });

      await page.review();

      expect(page.text()).toContain(text.review.title);
      expect(page.text()).not.toContain(
        defaultStorefrontSiteText.termsNotice.text,
      );
    });
  });

  describe('an account with no telephone number', () => {
    it('says so and will not send, rather than letting the API refuse it', async () => {
      const page = await render({ noPhone: true });
      await page.review();

      expect(page.text()).toContain(text.phoneMissing);
      expect(page.button(text.submit)?.disabled).toBe(true);

      page.button(text.submit)?.click();
      await page.settle();
      expect(submitted).not.toHaveBeenCalled();
    });

    it('leaves an account that has one alone', async () => {
      const page = await render();
      await page.review();

      expect(page.text()).not.toContain(text.phoneMissing);
      expect(page.button(text.submit)?.disabled).toBe(false);
    });
  });

  describe('a staff session', () => {
    it('says staff do not buy and will not send', async () => {
      const page = await render({ role: 'manager' });
      await page.review();

      expect(page.text()).toContain(text.errors.staffAccount);
      expect(page.button(text.submit)?.disabled).toBe(true);

      page.button(text.submit)?.click();
      await page.settle();
      expect(submitted).not.toHaveBeenCalled();
    });

    it('says that and not the missing-phone notice, which is not the reason', async () => {
      const page = await render({ role: 'admin', noPhone: true });
      await page.review();

      expect(page.text()).not.toContain(text.phoneMissing);
    });
  });

  describe('sending the order', () => {
    it('sends what the form was answered with', async () => {
      const page = await render();

      page.drafts.patch({
        preferredDate: wishedDate,
        customerNote: 'Ring the bell at the back gate.',
      });
      await page.review();

      page.button(text.submit)?.click();
      await page.settle();

      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({
        fulfilmentMethod: 'delivery',
        // The account's own party is resolved by the server, not asserted here.
        party: null,
        pickupLocationKey: null,
        // The account is a company, so the transfer is the method it can take.
        paymentMethod: 'bank-transfer',
        preferredDate: wishedDate,
        customerNote: 'Ring the bell at the back gate.',
      });
      expect(sent[0].deliveryAddress).toMatchObject({ postalCode: '20359' });
      // Ticked "the same address": the invoice goes where the goods do.
      expect(sent[0].billingAddress).toEqual(sent[0].deliveryAddress);
    });

    it('names the order back and empties the cart', async () => {
      const page = await render();

      await page.review();
      page.button(text.submit)?.click();
      await page.settle();

      expect(page.text()).toContain(text.successHeading);
      expect(page.text()).toContain('CK-260827-0042');
      expect(page.drafts.draft().customerNote).toBeNull();
    });

    it('puts a refusal in the customer’s own words', async () => {
      const page = await render({
        submit: { ok: false, code: 'billing-details-required' },
      });

      await page.review();
      page.button(text.submit)?.click();
      await page.settle();

      expect(page.text()).toContain(text.errors.billingDetailsRequired);
      expect(page.text()).not.toContain(text.successHeading);
    });

    // Open past midnight: the day chosen yesterday is today now, and the
    // server says so. The field has to agree, or the same day goes again.
    it('takes a day no longer on offer back to the field that chose it', async () => {
      const page = await render({
        submit: { ok: false, code: 'preferred-date-unavailable' },
      });
      page.drafts.patch({ preferredDate: wishedDate });
      await page.review();

      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        vi.setSystemTime(new Date(`${wishedDate}T10:00:00Z`));
        page.button(text.submit)?.click();
        await page.settle();

        expect(page.text()).toContain(text.errors.preferredDateUnavailable);
        expect(page.text()).toContain(text.timing.unavailable);
        expect(page.text()).not.toContain(text.review.title);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('the named company’s document (FR-CART-12)', () => {
    /** Another company, named in full, so the order can be sent. */
    const nameCompany = async (page: Awaited<ReturnType<typeof render>>) => {
      page.drafts.patch({ party: 'company' });
      await page.settle();
      page.type('#party-companyName', 'Nordwerk AG');
      page.type('#party-companyId', 'DE987654321');
      await page.settle();
    };
    const pickFile = async (page: Awaited<ReturnType<typeof render>>) => {
      const picker = page.el.querySelector<HTMLInputElement>(
        'app-visitor-file-field input[type="file"]',
      );
      if (!picker) throw new Error('No company document field');
      const file = new File(['%PDF-'], 'Nordwerk.pdf', {
        type: 'application/pdf',
      });
      Object.defineProperty(picker, 'files', { value: [file] });
      picker.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve));
      await page.settle();
    };

    it('is asked only for a company the order names', async () => {
      const page = await render();
      expect(page.text()).not.toContain(text.party.companyDocument);

      await nameCompany(page);

      expect(page.text()).toContain(text.party.companyDocument);
    });

    it('sits under the company an account names', async () => {
      const page = await render();
      await nameCompany(page);

      expect(
        page.el.querySelector('app-party-choice app-visitor-file-field'),
      ).not.toBeNull();
    });

    it('sits under a guest’s company, before its contact', async () => {
      const page = await render({ guest: true });
      page.drafts.patch({ party: 'company' });
      await page.settle();

      const field = page.el.querySelector(
        'app-guest-details app-visitor-file-field',
      );
      const contact = page.el.querySelector('#contact-name');
      if (!field || !contact) throw new Error('No document or contact field');
      expect(
        field.compareDocumentPosition(contact) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('is sent with the order, and read back before it goes', async () => {
      const page = await render();
      await nameCompany(page);
      await pickFile(page);

      await page.review();
      expect(page.text()).toContain('Nordwerk.pdf');
      page.button(text.submit)?.click();
      await page.settle();

      expect(sent[0]).toMatchObject({ companyDocument: 'staged-token' });
    });

    it('is not sent once the order goes back to the account’s own party', async () => {
      const page = await render();
      await nameCompany(page);
      await pickFile(page);

      page.drafts.patch({ party: 'account' });
      await page.review();
      page.button(text.submit)?.click();
      await page.settle();

      expect(sent[0].companyDocument).toBeUndefined();
    });

    it('is asked for again when the shop no longer keeps it', async () => {
      const page = await render({
        submit: { ok: false, code: 'file-expired' },
      });
      await nameCompany(page);
      await pickFile(page);

      await page.review();
      page.button(text.submit)?.click();
      await page.settle();

      expect(page.text()).toContain(text.errors.companyDocumentExpired);
      expect(page.text()).not.toContain(text.review.title);
      expect(page.text()).not.toContain('Nordwerk.pdf');
    });
  });
});
