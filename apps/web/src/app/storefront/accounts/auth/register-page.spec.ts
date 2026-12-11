import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PartySuggestion } from '@b2b-catalog-platform/shared/core/accounts';
import { Page } from '@b2b-catalog-platform/shared/core/site';

import { withAccounts } from '../../../core/accounts/accounts-config.fixture';
import { PartiesService } from '../../../core/accounts/parties/parties.service';
import { PageService } from '../../../core/site/page.service';
import { withSite } from '../../../core/site/site-config.fixture';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { provideDigitMaskFormat } from '../../../platform/contact-fields';
import { VisitorFilesService } from '../../platform/visitor-files.service';
import { defaultStorefrontSiteText } from '../../site/site-text.fixture';
import { defaultStorefrontAccountsText } from '../accounts-text.fixture';
import { RegisterPage } from './register-page';
import { SignInService } from './sign-in.service';

const text = defaultStorefrontAccountsText.auth.register;

/** What the stubbed provider answers with; set per test. */
let parties: PartySuggestion[] = [];

const kontor: PartySuggestion = {
  name: 'Kontor GmbH',
  registrationId: 'DE123456789',
  entityType: 'legal',
  address: {
    street: 'Hafenstraße 12',
    postalCode: '20359',
    city: 'Hamburg',
    country: 'DE',
  },
};

function setInput(root: HTMLElement, selector: string, value: string): void {
  const input = root.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`no element for ${selector}`);
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function blur(root: HTMLElement, selector: string): void {
  const input = root.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`no element for ${selector}`);
  // Both, as a browser fires them: the field listens for the bubbling one.
  input.dispatchEvent(new FocusEvent('blur'));
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
}

function check(root: HTMLElement, selector: string): void {
  const input = root.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`no element for ${selector}`);
  input.click();
}

const consentPage: Page = {
  version: 3,
  title: 'Consent: customer account',
  bodyHtml: '<p>Text.</p>',
  consentLabel: 'I [consent] to the processing of my details.',
  updatedAt: '2026-10-05T10:00:00.000Z',
};

/** The demo asks for no consent; these specs drive the form that does. */
const askingConfig = withSite({ consent: { contact: true, account: true } });

async function render(
  result: Awaited<ReturnType<SignInService['register']>> = 'ok',
  config = askingConfig,
) {
  const register = vi.fn<SignInService['register']>().mockResolvedValue(result);
  const getPage = vi
    .fn<PageService['getPage']>()
    .mockResolvedValue(consentPage);
  const suggest = vi.fn(async () => parties);
  const stage = vi.fn<VisitorFilesService['stage']>().mockResolvedValue({
    token: 'staged-token',
    fileName: 'Profil.pdf',
    contentType: 'application/pdf',
    byteSize: 2048,
  });

  TestBed.configureTestingModule({
    imports: [RegisterPage],
    providers: [
      provideDigitMaskFormat(),
      provideRouter([]),
      { provide: PartiesService, useValue: { suggest } },
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      provideUiText(),
      { provide: DEPLOYMENT_CONFIG, useValue: config },
      { provide: SignInService, useValue: { register } },
      { provide: PageService, useValue: { getPage } },
      { provide: VisitorFilesService, useValue: { stage } },
    ],
  });

  const fixture = TestBed.createComponent(RegisterPage);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const sync = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const submit = () =>
    el.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();

  /** Everything a private person has to give. */
  const fillPerson = async () => {
    setInput(el, '#firstName', 'Jane');
    setInput(el, '#lastName', 'Doe');
    setInput(el, '#email', 'jane@example.com');
    setInput(el, '#phone', '4012345678');
    check(el, 'input[type="checkbox"]');
    await sync();
  };

  /** Both halves of the invoiced party, which a company must give. */
  const chooseCompany = async (companyName = 'Kontor GmbH') => {
    check(el, 'input[value="company"]');
    await sync();
    setInput(el, '#companyName', companyName);
    await sync();
  };

  /**
   * Picks the first suggestion out of whichever field is asked for. Typing
   * enough to trigger the request, waiting out the debounce, then the row.
   */
  const pickCompany = async (
    field: 'companyName' | 'companyRegistrationId',
  ) => {
    setInput(el, `#${field}`, 'Kontor');
    await new Promise((resolve) => setTimeout(resolve, 350));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const option = el.querySelector<HTMLElement>('[role="option"]');
    if (!option) throw new Error('no suggestion offered');
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await sync();
  };

  return {
    fixture,
    el,
    register,
    getPage,
    suggest,
    sync,
    submit,
    fillPerson,
    chooseCompany,
    pickCompany,
    stage,
  };
}

/** Picks a file as the browser's dialog would hand it over. */
function pickFile(root: HTMLElement): void {
  const picker = root.querySelector<HTMLInputElement>('input[type="file"]');
  if (!picker) throw new Error('no file picker');
  const file = new File(['%PDF-'], 'Profil.pdf', { type: 'application/pdf' });
  Object.defineProperty(picker, 'files', { value: [file], configurable: true });
  picker.dispatchEvent(new Event('change'));
}

describe('RegisterPage', () => {
  beforeEach(() => {
    parties = [kontor];
  });

  it('does not submit an empty form, and says why', async () => {
    const { el, register, sync, submit } = await render();

    submit();
    await sync();

    expect(register).not.toHaveBeenCalled();
    expect(el.textContent).toContain(
      defaultSharedText.fields.firstName.required,
    );
    expect(el.textContent).toContain(
      defaultSharedText.fields.lastName.required,
    );
    expect(el.textContent).toContain(defaultSharedText.fields.email.required);
    expect(el.textContent).toContain(defaultSharedText.fields.phone.required);
    expect(el.textContent).toContain(
      defaultStorefrontSiteText.consentBox.required,
    );
  });

  it('rejects an address the server would reject too', async () => {
    const { el, register, sync, submit, fillPerson } = await render();

    await fillPerson();
    setInput(el, '#email', 'jane@example');
    submit();
    await sync();

    expect(register).not.toHaveBeenCalled();
    expect(el.textContent).toContain(defaultSharedText.fields.email.invalid);
  });

  // Half an address is unfinished, not wrong: judging it on the first letter
  // is the "scolding form" everyone hates.
  it('does not judge an address while it is still being typed', async () => {
    const { el, sync } = await render();

    setInput(el, '#email', 'j');
    await sync();

    expect(el.textContent).not.toContain(
      defaultSharedText.fields.email.invalid,
    );
  });

  it('reports a malformed address once the field is left', async () => {
    const { el, sync } = await render();

    setInput(el, '#email', 'jane@example');
    blur(el, '#email');
    await sync();

    expect(el.textContent).toContain(defaultSharedText.fields.email.invalid);
  });

  it('refuses a name with a digit in it', async () => {
    const { el, sync } = await render();

    setInput(el, '#firstName', 'Jane2');
    blur(el, '#firstName');
    setInput(el, '#lastName', 'Doe');
    blur(el, '#lastName');
    await sync();

    expect(el.textContent).toContain(
      defaultSharedText.fields.firstName.invalid,
    );
    expect(el.textContent).not.toContain(
      defaultSharedText.fields.lastName.invalid,
    );
  });

  // Reward the correction: the message goes on the keystroke that fixes it.
  it('clears the message as soon as the address becomes valid', async () => {
    const { el, sync } = await render();

    setInput(el, '#email', 'jane@example');
    blur(el, '#email');
    await sync();

    setInput(el, '#email', 'jane@example.com');
    await sync();

    expect(el.textContent).not.toContain(
      defaultSharedText.fields.email.invalid,
    );
  });

  // Tabbing through to see what the form asks for is not a mistake.
  it('stays quiet about a required field that was only visited', async () => {
    const { el, sync } = await render();

    blur(el, '#firstName');
    await sync();

    expect(el.textContent).not.toContain(
      defaultSharedText.fields.firstName.required,
    );
  });

  it('sends a private person, with the country code on the phone', async () => {
    const { register, sync, submit, fillPerson } = await render();

    await fillPerson();
    submit();
    await sync();

    expect(register).toHaveBeenCalledWith({
      email: 'jane@example.com',
      firstName: 'Jane',
      lastName: 'Doe',
      phone: `${defaultDeploymentConfig.phoneInput?.countryCode}4012345678`,
      customerType: 'person',
      companyName: undefined,
      companyRegistrationId: undefined,
      website: undefined,
      consentVersion: 3,
    });
  });

  // The registration number is only asked of a company, and only sent by one.
  describe('a shop that sells to one kind of customer (FR-AUTH-13)', () => {
    it('asks a companies-only shop’s registrant for the company straight away', async () => {
      const { el, register, sync, submit, fillPerson } = await render(
        'ok',
        withAccounts({ customerTypes: ['company'] }, askingConfig),
      );

      expect(el.querySelector('input[value="person"]')).toBeNull();
      expect(el.textContent).not.toContain(text.customerType);
      expect(el.querySelector('#companyRegistrationId')).not.toBeNull();

      await fillPerson();
      setInput(el, '#companyName', 'Kontor GmbH');
      setInput(el, '#companyRegistrationId', 'DE123456789');
      await sync();
      submit();
      await sync();

      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({
          customerType: 'company',
          companyName: 'Kontor GmbH',
          companyRegistrationId: 'DE123456789',
        }),
      );
    });

    it('does not let a companies-only registrant leave the company out', async () => {
      const { el, register, sync, submit, fillPerson } = await render(
        'ok',
        withAccounts({ customerTypes: ['company'] }, askingConfig),
      );

      await fillPerson();
      submit();
      await sync();

      expect(register).not.toHaveBeenCalled();
      expect(el.textContent).toContain(
        defaultSharedText.fields.companyName.required,
      );
    });

    it('asks a persons-only shop’s registrant about no company at all', async () => {
      const { el, register, sync, submit, fillPerson } = await render(
        'ok',
        withAccounts({ customerTypes: ['person'] }, askingConfig),
      );

      expect(el.querySelector('input[value="company"]')).toBeNull();
      expect(el.querySelector('#companyName')).toBeNull();

      await fillPerson();
      submit();
      await sync();

      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ customerType: 'person' }),
      );
    });
  });

  it('shows the registration number field only for a company', async () => {
    const { el, sync, chooseCompany } = await render();

    expect(el.querySelector('#companyRegistrationId')).toBeNull();

    await chooseCompany();
    expect(el.querySelector('#companyRegistrationId')).not.toBeNull();

    check(el, 'input[value="person"]');
    await sync();
    expect(el.querySelector('#companyRegistrationId')).toBeNull();
  });

  // Staff approve on both halves: the name they match against their own
  // records, the number they can check it against.
  it('asks a company for its name as well as its number', async () => {
    const { el, register, sync, submit, fillPerson, chooseCompany } =
      await render();

    await chooseCompany();
    await fillPerson();
    setInput(el, '#companyRegistrationId', 'DE123456789');
    setInput(el, '#companyName', '');
    await sync();
    submit();
    await sync();

    expect(register).not.toHaveBeenCalled();
    expect(el.textContent).toContain(
      defaultSharedText.fields.companyName.required,
    );
  });

  // The contract refuses them against a private person, so switching back
  // clears them rather than leaving a stale value to be rejected.
  it('drops the company fields when the applicant is a private person', async () => {
    const { el, register, sync, submit, fillPerson, chooseCompany } =
      await render();

    await chooseCompany();
    setInput(el, '#companyRegistrationId', 'DE123456789');
    await sync();
    check(el, 'input[value="person"]');
    await sync();
    await fillPerson();
    submit();
    await sync();

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({
        customerType: 'person',
        companyName: undefined,
        companyRegistrationId: undefined,
      }),
    );
  });

  it('sends the registration number as it was typed', async () => {
    const { el, register, sync, submit, fillPerson, chooseCompany } =
      await render();

    await chooseCompany();
    await fillPerson();
    // The whole number, typed as it is printed on a letterhead. Nothing is
    // prefixed for the visitor and nothing is masked away; the contract
    // normalizes what travels.
    setInput(el, '#companyRegistrationId', 'DE123456789');
    await sync();
    submit();
    await sync();

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({
        customerType: 'company',
        companyName: 'Kontor GmbH',
        companyRegistrationId: 'DE123456789',
      }),
    );
  });

  // Two shapes are configured and the field asks for neither in particular:
  // whichever the customer has is measured against all of them.
  it('takes a number in any configured shape', async () => {
    const { el, register, sync, submit, fillPerson, chooseCompany } =
      await render();

    await chooseCompany();
    await fillPerson();
    setInput(el, '#companyRegistrationId', '1234567890');
    await sync();
    submit();
    await sync();

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ companyRegistrationId: '1234567890' }),
    );
  });

  it('refuses a number that does not match the deployment format', async () => {
    const { el, register, sync, submit, fillPerson, chooseCompany } =
      await render();

    await chooseCompany();
    await fillPerson();
    setInput(el, '#companyRegistrationId', '12345');
    await sync();
    submit();
    await sync();

    expect(register).not.toHaveBeenCalled();
    expect(el.textContent).toContain(
      defaultDeploymentConfig.companyIdInput?.formats[0].example ?? '',
    );
  });

  // The API answers a known address alike, so the page claims no account,
  // only that something was sent if it could be.
  it('confirms without claiming the address was new', async () => {
    const { el, sync, submit, fillPerson } = await render();

    await fillPerson();
    submit();
    await sync();

    expect(el.querySelector('form')).toBeNull();
    expect(el.textContent).toContain(text.successHeading);
    expect(el.textContent).toContain(text.success);
    expect(el.textContent).not.toContain('jane@example.com');
  });

  // The mask says how many digits this deployment expects; half of them is the
  // most likely way to end up with a customer nobody can call.
  it('refuses a phone number that does not fill the mask', async () => {
    const { el, register, sync, submit, fillPerson } = await render();

    await fillPerson();
    setInput(el, '#phone', '4012');
    submit();
    await sync();

    expect(register).not.toHaveBeenCalled();
    expect(el.textContent).toContain(defaultSharedText.fields.phone.incomplete);
  });

  it('passes the honeypot along when a bot fills it', async () => {
    const { el, register, sync, submit, fillPerson } = await render();

    await fillPerson();
    setInput(el, '#website', 'http://spam.example');
    submit();
    await sync();

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ website: 'http://spam.example' }),
    );
  });

  it('keeps the form and reports the failure when the request errors', async () => {
    const { el, sync, submit, fillPerson } = await render('error');

    await fillPerson();
    submit();
    await sync();

    expect(el.querySelector('form')).not.toBeNull();
    expect(el.textContent).toContain(text.error);
  });

  // The text changed while the form was open: the new wording is shown and
  // the box asked again, rather than the request reported as failed.
  it('asks again when the consent text changed under the form', async () => {
    const { el, register, getPage, sync, submit, fillPerson } =
      await render('consent-stale');
    getPage.mockResolvedValue({ ...consentPage, version: 4 });

    await fillPerson();
    submit();
    await sync();
    await sync();

    expect(el.textContent).toContain(
      defaultStorefrontSiteText.consentBox.changed,
    );
    expect(el.textContent).not.toContain(text.error);

    register.mockResolvedValue('ok');
    check(el, 'input[type="checkbox"]');
    submit();
    await sync();

    expect(register).toHaveBeenLastCalledWith(
      expect.objectContaining({ consentVersion: 4 }),
    );
  });

  describe('company suggestions (FR-AUTH-09)', () => {
    // Both fields ask one provider, so neither is the right one to start in,
    // and neither is disabled to steer.
    it.each(['companyRegistrationId', 'companyName'] as const)(
      'fills both fields from a row picked in %s',
      async (field) => {
        const { el, sync, chooseCompany, pickCompany } = await render();

        await chooseCompany('');
        await sync();
        await pickCompany(field);

        expect(el.querySelector<HTMLInputElement>('#companyName')?.value).toBe(
          'Kontor GmbH',
        );
        expect(
          el.querySelector<HTMLInputElement>('#companyRegistrationId')?.value,
        ).toBe('DE123456789');
      },
    );

    // FR-AUTH-10: the registered address of the company they picked becomes
    // the account's first saved address.
    it('sends the picked company’s registered address', async () => {
      const { register, sync, submit, fillPerson, chooseCompany, pickCompany } =
        await render();

      await chooseCompany('');
      await fillPerson();
      await pickCompany('companyName');
      submit();
      await sync();

      expect(register.mock.calls[0][0].billingAddress).toMatchObject({
        street: 'Hafenstraße 12',
        postalCode: '20359',
        city: 'Hamburg',
        entityType: 'legal',
      });
    });

    // An individual entrepreneur's registered address is their home. The
    // server refuses to seed one, and the form does not offer it either.
    it('marks an individual as one, so no address is seeded from it', async () => {
      parties = [{ ...kontor, entityType: 'individual' }];
      const { register, sync, submit, fillPerson, chooseCompany, pickCompany } =
        await render();

      await chooseCompany('');
      await fillPerson();
      await pickCompany('companyName');
      submit();
      await sync();

      expect(register.mock.calls[0][0].billingAddress?.entityType).toBe(
        'individual',
      );
    });

    // Picking a company and then typing a different one over it means the
    // address on file is not that company's.
    it('drops the address once the name is typed over', async () => {
      const {
        el,
        register,
        sync,
        submit,
        fillPerson,
        chooseCompany,
        pickCompany,
      } = await render();

      await chooseCompany('');
      await fillPerson();
      await pickCompany('companyName');
      setInput(el, '#companyName', 'Something Else GmbH');
      await sync();
      submit();
      await sync();

      expect(register.mock.calls[0][0].billingAddress).toBeUndefined();
    });

    // Nothing about a registration depends on a suggestion having arrived.
    it('registers a company the provider does not know', async () => {
      parties = [];
      const { el, register, sync, submit, fillPerson, chooseCompany } =
        await render();

      await chooseCompany();
      await fillPerson();
      setInput(el, '#companyRegistrationId', 'DE123456789');
      await sync();
      submit();
      await sync();

      expect(register).toHaveBeenCalledTimes(1);
      expect(register.mock.calls[0][0].billingAddress).toBeUndefined();
    });
  });

  describe('a company document (FR-AUTH-14)', () => {
    const fillCompany = async (view: Awaited<ReturnType<typeof render>>) => {
      await view.fillPerson();
      await view.chooseCompany();
      setInput(view.el, '#companyRegistrationId', 'DE123456789');
      await view.sync();
    };

    it('is offered to a company only, and optional', async () => {
      const { el, sync } = await render();
      expect(el.textContent).not.toContain(text.companyDocument);

      check(el, 'input[value="company"]');
      await sync();

      expect(el.textContent).toContain(text.companyDocument);
      expect(el.textContent).toContain(defaultSharedText.optional);
    });

    it('sends the staged file’s token with the registration', async () => {
      const view = await render();
      await fillCompany(view);

      pickFile(view.el);
      await view.sync();
      expect(view.el.textContent).toContain('Profil.pdf');
      view.submit();
      await view.sync();

      expect(view.register).toHaveBeenCalledWith(
        expect.objectContaining({ companyDocument: 'staged-token' }),
      );
    });

    it('tells a refusal beside the field, and sends the form without it', async () => {
      const view = await render();
      view.stage.mockResolvedValue('pdf-locked');
      await fillCompany(view);

      pickFile(view.el);
      await view.sync();
      expect(view.el.textContent).toContain(
        defaultStorefrontText.visitorFile.refused['pdf-locked'],
      );

      // Optional: a refused file holds nothing up.
      view.submit();
      await view.sync();
      expect(view.register.mock.calls[0][0].companyDocument).toBeUndefined();
    });

    it('asks for the file again when the shop no longer keeps it', async () => {
      const view = await render('file-expired');
      await fillCompany(view);
      pickFile(view.el);
      await view.sync();

      view.submit();
      await view.sync();

      expect(view.el.textContent).toContain(
        defaultStorefrontText.visitorFile.refused['file-expired'],
      );
      expect(view.el.textContent).not.toContain('Profil.pdf');
      expect(view.el.textContent).not.toContain(text.successHeading);
    });

    it('sends no document for a registrant who turned back into a person', async () => {
      const view = await render();
      await fillCompany(view);
      pickFile(view.el);
      await view.sync();

      check(view.el, 'input[value="person"]');
      await view.sync();
      view.submit();
      await view.sync();

      expect(view.register.mock.calls[0][0].companyDocument).toBeUndefined();
    });
  });
});
