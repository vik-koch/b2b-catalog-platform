import { TestBed } from '@angular/core/testing';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';

import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { defaultStorefrontAccountsText } from '../accounts-text.fixture';
import { CompanyDocumentPanel } from './company-document-panel';

const text = defaultStorefrontAccountsText.account.companyDocument;

const document: CompanyDocument = {
  fileName: 'Firmenprofil.pdf',
  contentType: 'application/pdf',
  byteSize: 2048,
};

describe('CompanyDocumentPanel (FR-AUTH-14)', () => {
  it('names the document and opens it, offering nothing to change', async () => {
    TestBed.configureTestingModule({
      imports: [CompanyDocumentPanel],
      providers: [
        { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
        { provide: SHARED_TEXT, useValue: defaultSharedText },
      ],
    });
    const fixture = TestBed.createComponent(CompanyDocumentPanel);
    fixture.componentRef.setInput('document', document);
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Firmenprofil.pdf');
    expect(el.textContent).toContain(text.hint);
    const link = el.querySelector<HTMLAnchorElement>(
      'a[href="/api/account/company-document"]',
    );
    expect(link?.getAttribute('aria-label')).toBe(text.open);
    expect(link?.target).toBe('_blank');
    expect(el.querySelector('button')).toBeNull();
    expect(el.querySelector('input[type="file"]')).toBeNull();
  });
});
