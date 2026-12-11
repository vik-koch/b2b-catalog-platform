import { TestBed } from '@angular/core/testing';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';
import { ConfirmService } from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { defaultAdminText } from '../../../platform/config/admin-text.fixture';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { defaultAdminAccountsText } from '../accounts-text.fixture';
import { CompanyDocumentEditor } from './company-document-editor';
import { StaffUsersService } from './users.service';

const text = defaultAdminAccountsText.users.detail.companyDocument;

const profile: CompanyDocument = {
  fileName: 'Firmenprofil.pdf',
  contentType: 'application/pdf',
  byteSize: 2048,
};

async function render(
  initial: CompanyDocument | null,
  options: { confirmed?: boolean } = {},
) {
  const replaceCompanyDocument = vi
    .fn<StaffUsersService['replaceCompanyDocument']>()
    .mockResolvedValue({ ...profile, fileName: 'Neu.pdf' });
  const removeCompanyDocument = vi
    .fn<StaffUsersService['removeCompanyDocument']>()
    .mockResolvedValue();
  const ask = vi.fn(async () => options.confirmed ?? true);

  TestBed.configureTestingModule({
    imports: [CompanyDocumentEditor],
    providers: [
      { provide: ADMIN_TEXT, useValue: defaultAdminText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      {
        provide: StaffUsersService,
        useValue: { replaceCompanyDocument, removeCompanyDocument },
      },
      { provide: ConfirmService, useValue: { ask } },
    ],
  });
  const fixture = TestBed.createComponent(CompanyDocumentEditor);
  fixture.componentRef.setInput('userId', 'u1');
  fixture.componentRef.setInput('initial', initial);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const sync = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const pick = async () => {
    const picker = el.querySelector<HTMLInputElement>('input[type="file"]');
    if (!picker) throw new Error('no file picker');
    const file = new File(['%PDF-'], 'Neu.pdf', { type: 'application/pdf' });
    Object.defineProperty(picker, 'files', { value: [file] });
    picker.dispatchEvent(new Event('change'));
    await sync();
    return file;
  };
  const clickRemove = async () => {
    el.querySelector<HTMLButtonElement>(
      `button[aria-label="${text.remove}"]`,
    )?.click();
    await sync();
  };
  return {
    el,
    pick,
    clickRemove,
    ask,
    replaceCompanyDocument,
    removeCompanyDocument,
  };
}

describe('CompanyDocumentEditor (FR-AUTH-14)', () => {
  it('opens the document the account carries', async () => {
    const { el } = await render(profile);

    expect(el.textContent).toContain('Firmenprofil.pdf');
    const link = el.querySelector<HTMLAnchorElement>(
      'a[href="/api/admin/users/u1/company-document"]',
    );
    expect(link?.target).toBe('_blank');
  });

  it('replaces it with the file staff pick', async () => {
    const view = await render(profile);

    const file = await view.pick();

    expect(view.replaceCompanyDocument).toHaveBeenCalledWith('u1', file);
    expect(view.el.textContent).toContain('Neu.pdf');
  });

  it('attaches one where the account had none', async () => {
    const view = await render(null);
    expect(view.el.textContent).toContain(defaultAdminText.upload.choose);

    await view.pick();

    expect(view.el.textContent).toContain('Neu.pdf');
  });

  it('keeps the document when the file is refused, and says so', async () => {
    const view = await render(profile);
    view.replaceCompanyDocument.mockRejectedValue(new Error('422'));

    await view.pick();

    expect(view.el.textContent).toContain('Firmenprofil.pdf');
    expect(view.el.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('removes it once confirmed', async () => {
    const view = await render(profile);

    await view.clickRemove();

    expect(view.removeCompanyDocument).toHaveBeenCalledWith('u1');
    expect(view.el.textContent).toContain(defaultAdminText.upload.choose);
  });

  it('keeps it when the removal is not confirmed', async () => {
    const view = await render(profile, { confirmed: false });

    await view.clickRemove();

    expect(view.removeCompanyDocument).not.toHaveBeenCalled();
    expect(view.el.textContent).toContain('Firmenprofil.pdf');
  });
});
