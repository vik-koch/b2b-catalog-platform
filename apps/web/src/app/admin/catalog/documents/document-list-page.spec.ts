import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ProductDocument } from '@b2b-catalog-platform/shared/admin/catalog';
import { ConfirmService } from '@b2b-catalog-platform/ui/overlay/confirm.service';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { defaultAdminText } from '../../../platform/config/admin-text.fixture';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { provideGridText } from '../../platform/provide-grid-text';
import { defaultAdminCatalogText } from '../catalog-text.fixture';
import { DocumentListPage } from './document-list-page';
import { DocumentsService } from './documents.service';

const text = defaultAdminCatalogText.documents.list;

const storedFile = {
  url: '/documents/aaaaaaaaaaaa.pdf',
  name: 'certificate.pdf',
  contentType: 'application/pdf' as const,
  byteSize: 2048,
};

function document(overrides: Partial<ProductDocument> = {}): ProductDocument {
  return {
    id: 'doc-1',
    title: 'Certificate of analysis',
    file: storedFile,
    link: null,
    fileKept: false,
    linkKept: false,
    issuedAt: '2026-01-15',
    expiresAt: '2027-01-15',
    productCount: 0,
    unpublishedProductCount: 0,
    updatedAt: '2026-08-01T00:00:00.000Z',
    ...overrides,
  };
}

async function render(
  options: {
    documents?: ProductDocument[];
    searchTerm?: string;
    status?: string;
    remove?: Awaited<ReturnType<DocumentsService['remove']>>;
    confirmed?: boolean;
    timeZone?: string;
  } = {},
) {
  const service = {
    list: vi.fn(async () => options.documents ?? [document()]),
    remove: vi.fn(async () => options.remove ?? { ok: true as const }),
  };
  const confirm = { ask: vi.fn(async () => options.confirmed ?? true) };

  TestBed.configureTestingModule({
    imports: [DocumentListPage],
    providers: [
      provideUiText(),
      provideGridText(),
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: ADMIN_TEXT, useValue: defaultAdminText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      {
        provide: DEPLOYMENT_CONFIG,
        useValue: {
          ...defaultDeploymentConfig,
          timeZone: options.timeZone ?? defaultDeploymentConfig.timeZone,
        },
      },
      { provide: DocumentsService, useValue: service },
      { provide: ConfirmService, useValue: confirm },
    ],
  });

  const fixture = TestBed.createComponent(DocumentListPage);
  fixture.componentRef.setInput('searchTerm', options.searchTerm ?? '');
  fixture.componentRef.setInput('status', options.status ?? '');
  await fixture.whenStable();
  fixture.detectChanges();

  const el = fixture.nativeElement as HTMLElement;
  /** What the table's rows say, without the headings that carry the filter. */
  const rows = () => el.querySelector('tbody')?.textContent ?? '';
  return { fixture, el, rows, service, confirm };
}

/** An ISO day `days` from now: the states are relative to today. */
function day(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** One document in each expiry state, plus one that never comes due. */
const everyState = [
  document({ id: 'valid', title: 'Still valid', expiresAt: day(200) }),
  document({ id: 'soon', title: 'Running out', expiresAt: day(10) }),
  document({ id: 'gone', title: 'Lapsed', expiresAt: day(-1) }),
  document({ id: 'never', title: 'No date', expiresAt: null }),
];

/** Two rows that differ in both searchable fields. */
const twoDocuments = [
  document({ id: 'a', title: 'Certificate of analysis' }),
  document({
    id: 'b',
    title: 'Data sheet',
    file: { ...storedFile, name: 'sheet.pdf' },
  }),
];

describe('DocumentListPage', () => {
  it('lists a document with its file and expiry', async () => {
    const { el } = await render();

    expect(el.textContent).toContain('Certificate of analysis');
    expect(el.textContent).toContain('certificate.pdf');
    // The file's type and size, formatted where they are shown.
    expect(el.textContent).toContain('PDF');
    expect(el.textContent).toContain('2 kB');
  });

  it('says how many of its products are unpublished, and leads to them', async () => {
    const { el } = await render({
      documents: [document({ productCount: 5, unpublishedProductCount: 4 })],
    });

    const label = defaultAdminCatalogText.products.unpublishedCount.replace(
      '{count}',
      '4',
    );
    const link = [...el.querySelectorAll('tbody a')].find(
      (a) => a.textContent?.trim() === label,
    );
    expect(link?.getAttribute('href')).toContain('documentId=doc-1');
    expect(link?.getAttribute('href')).toContain('state=unpublished');
  });

  // FR-DOC-06: nginx no longer serves a kept file, so the title must not lead
  // to its public address.
  it('marks a kept part and opens a kept file through the API', async () => {
    const { el } = await render({
      documents: [
        document({
          fileKept: true,
          link: 'https://example.org/register/1',
        }),
      ],
    });

    const row = el.querySelector('tbody tr') as HTMLElement;
    expect(
      row.querySelector('a[href="/api/documents/aaaaaaaaaaaa.pdf"]'),
    ).toBeTruthy();
    expect(row.querySelector('a[href^="/documents/"]')).toBeNull();
    // Once, beside the file: the link is open.
    expect(row.textContent?.split(text.kept).length).toBe(2);
  });

  it('says so when a document never expires', async () => {
    const { el } = await render({
      documents: [document({ expiresAt: null })],
    });
    expect(el.textContent).toContain(text.noExpiry);
  });

  it('narrows the list by title, in the browser', async () => {
    const { el, service } = await render({
      documents: twoDocuments,
      searchTerm: 'data',
    });

    expect(el.textContent).toContain('Data sheet');
    expect(el.textContent).not.toContain('Certificate of analysis');
    // The whole list is fetched once; the search does not go to the server.
    expect(service.list).toHaveBeenCalledTimes(1);
  });

  it('narrows the list by file name too', async () => {
    const { el } = await render({
      documents: twoDocuments,
      searchTerm: 'sheet.pdf',
    });

    expect(el.textContent).toContain('Data sheet');
    expect(el.textContent).not.toContain('Certificate of analysis');
  });

  describe('a link (FR-DOC-05)', () => {
    const link = 'https://www.example.org/register/0001';

    it('opens a link-only document at its link, named by its site', async () => {
      const { rows, el } = await render({
        documents: [document({ file: null, link })],
      });

      const title = [...el.querySelectorAll('tbody a')].find((a) =>
        a.textContent?.includes('Certificate of analysis'),
      );
      expect(title?.getAttribute('href')).toBe(link);
      expect(rows()).toContain(text.link);
      expect(rows()).toContain('example.org');
      expect(rows()).not.toContain('PDF');
    });

    it('names both the file and the link where a document has both', async () => {
      const { rows } = await render({ documents: [document({ link })] });

      expect(rows()).toContain('PDF');
      expect(rows()).toContain('certificate.pdf');
      expect(rows()).toContain('example.org');
    });

    // Each source on its own line, so one long name cannot hide the other.
    it('gives the file and the link a line each, with no dot inside', async () => {
      const { el } = await render({ documents: [document({ link })] });

      const lines = [
        ...el.querySelectorAll('tbody td:nth-child(2) > span'),
      ].map((line) => line.textContent?.replace(/\s+/g, ' ').trim());
      expect(lines).toEqual([
        'PDF 2 kB certificate.pdf',
        `${text.link} example.org`,
      ]);
    });

    it('narrows the list by link too', async () => {
      const { el } = await render({
        documents: [
          document({ id: 'a', title: 'Certificate of analysis' }),
          document({ id: 'b', title: 'Data sheet', file: null, link }),
        ],
        searchTerm: 'example',
      });

      expect(el.textContent).toContain('Data sheet');
      expect(el.textContent).not.toContain('Certificate of analysis');
    });
  });

  it('says the list is empty when there are no documents', async () => {
    const { el } = await render({ documents: [] });
    expect(el.textContent).toContain(text.empty);
  });

  it('says the search matched nothing, which is a different answer', async () => {
    const { el } = await render({ searchTerm: 'nothing matches this' });
    expect(el.textContent).toContain(text.noResults);
  });

  // Read off the rows, never off the whole page: the filter's own options
  // name every state, so a page-wide search finds the words whatever the rows
  // say.
  it('states every status, current documents included', async () => {
    const { rows } = await render({ documents: everyState });

    expect(rows()).toContain(text.statusExpiring);
    expect(rows()).toContain(text.statusExpired);
    // Twice: the one still current, and the one with no expiry at all.
    expect(rows().split(text.statusValid).length - 1).toBe(2);
  });

  // The shop's day, not the viewer's: in Auckland the 26th is already over.
  it('reads expiry against the shop’s today', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-08-26T13:00:00Z'));
      const { rows } = await render({
        documents: [document({ expiresAt: '2026-08-26' })],
        timeZone: 'Pacific/Auckland',
      });

      expect(rows()).toContain(text.statusExpired);
    } finally {
      vi.useRealTimers();
    }
  });

  it('narrows the list to one expiry state', async () => {
    const { el } = await render({ documents: everyState, status: 'expired' });

    expect(el.textContent).toContain('Lapsed');
    expect(el.textContent).not.toContain('Running out');
    expect(el.textContent).not.toContain('Still valid');
  });

  // What the panel's count links to: both states that are work, and neither
  // of the two that are not.
  it('narrows the list to everything that needs attention', async () => {
    const { el } = await render({ documents: everyState, status: 'due' });

    expect(el.textContent).toContain('Lapsed');
    expect(el.textContent).toContain('Running out');
    expect(el.textContent).not.toContain('Still valid');
    expect(el.textContent).not.toContain('No date');
  });

  // A document with no expiry is never work, so it belongs with the current
  // ones rather than in a fourth bucket of its own.
  it('counts a document with no expiry as valid', async () => {
    const { el } = await render({ documents: everyState, status: 'valid' });

    expect(el.textContent).toContain('No date');
    expect(el.textContent).toContain('Still valid');
    expect(el.textContent).not.toContain('Lapsed');
  });

  it('ignores an expiry filter the URL invented', async () => {
    const { el } = await render({ documents: everyState, status: 'yesterday' });

    expect(el.textContent).toContain('Lapsed');
    expect(el.textContent).toContain('Still valid');
  });

  it('deletes a document once it is confirmed', async () => {
    const { el, service, confirm } = await render();

    el.querySelector<HTMLElement>(
      `[title="${defaultAdminText.actions.delete}"]`,
    )?.click();
    await Promise.resolve();

    expect(confirm.ask).toHaveBeenCalled();
    expect(service.remove).toHaveBeenCalledWith('doc-1');
  });

  it('deletes nothing when the confirmation is declined', async () => {
    const { el, service } = await render({ confirmed: false });

    el.querySelector<HTMLElement>(
      `[title="${defaultAdminText.actions.delete}"]`,
    )?.click();
    await Promise.resolve();

    expect(service.remove).not.toHaveBeenCalled();
  });
});
