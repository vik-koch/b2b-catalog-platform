import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';

import { DocumentDetail } from '@b2b-catalog-platform/shared/admin/catalog';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { defaultAdminText } from '../../../platform/config/admin-text.fixture';
import { DEPLOYMENT_CONFIG } from '../../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../../platform/config/deployment-config.fixture';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { defaultAdminCatalogText } from '../catalog-text.fixture';
import { CategoriesService } from '../categories/categories.service';
import { ProductsService } from '../products/products.service';
import { DocumentEditorPage } from './document-editor-page';
import { DocumentsService } from './documents.service';

const text = defaultAdminCatalogText.documents.editor;

const storedFile = {
  url: '/documents/aaaaaaaaaaaa.pdf',
  name: 'certificate.pdf',
  contentType: 'application/pdf' as const,
  byteSize: 2048,
};

function document(overrides: Partial<DocumentDetail> = {}): DocumentDetail {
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
    products: [],
    updatedAt: '2026-08-01T00:00:00.000Z',
    ...overrides,
  };
}

async function render(
  options: {
    id?: string | null;
    existing?: DocumentDetail | undefined;
    upload?: DocumentDetail['file'] | Error;
    create?: Awaited<ReturnType<DocumentsService['create']>>;
    update?: Awaited<ReturnType<DocumentsService['update']>>;
  } = {},
) {
  const service = {
    get: vi.fn(async () => options.existing),
    uploadFile: vi.fn(async () => {
      if (options.upload instanceof Error) throw options.upload;
      return options.upload ?? storedFile;
    }),
    create: vi.fn(
      async () => options.create ?? { ok: true as const, document: document() },
    ),
    update: vi.fn(
      async () => options.update ?? { ok: true as const, document: document() },
    ),
  };

  TestBed.configureTestingModule({
    imports: [DocumentEditorPage],
    providers: [
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: ADMIN_TEXT, useValue: defaultAdminText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: DEPLOYMENT_CONFIG, useValue: defaultDeploymentConfig },
      { provide: DocumentsService, useValue: service },
      // The picker inside the form asks for the catalog; nothing here is about
      // what it lists.
      {
        provide: ProductsService,
        useValue: {
          list: async () => ({
            items: [],
            pagination: { page: 1, pageSize: 50, total: 0, totalPages: 0 },
          }),
        },
      },
      { provide: CategoriesService, useValue: { list: async () => [] } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap(
              options.id === undefined ? {} : { id: options.id ?? '' },
            ),
            queryParamMap: convertToParamMap({}),
          },
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(DocumentEditorPage);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;

  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  /** A field's control, through the label that names it. */
  const control = (label: string) => {
    const caption = [...el.querySelectorAll('label')].find((l) =>
      l.textContent?.includes(label),
    );
    return caption?.htmlFor
      ? el.querySelector<HTMLInputElement>(`#${caption.htmlFor}`)
      : null;
  };
  const type = async (label: string, value: string) => {
    const field = control(label);
    if (!field) throw new Error(`no field for ${label}`);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await settle();
  };
  /** A browser reports a picked date as both input and change. */
  const pickDate = async (label: string, value: string) => {
    const input = control(label);
    if (!input) throw new Error(`no date field for ${label}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    await settle();
  };
  const typeLink = async (value: string) => {
    const input = el.querySelector<HTMLInputElement>('input[type="url"]');
    if (!input) throw new Error('no link field');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  };
  const choose = async (file: File) => {
    const input = el.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('no file input');
    Object.defineProperty(input, 'files', { value: [file], writable: true });
    input.dispatchEvent(new Event('change'));
    await settle();
  };
  const save = async () => {
    const button = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes(defaultAdminText.actions.save),
    );
    button?.click();
    await settle();
  };
  /** The first message on the page: beside a field, or the save's own. */
  const error = () => el.querySelector('[uiErrorText]')?.textContent?.trim();

  return {
    fixture,
    el,
    service,
    type,
    typeLink,
    pickDate,
    choose,
    save,
    error,
    settle,
  };
}

const pdf = () =>
  new File([new Uint8Array([1, 2, 3])], 'certificate.pdf', {
    type: 'application/pdf',
  });

describe('DocumentEditorPage', () => {
  it('uploads the file as soon as it is chosen, before any save', async () => {
    const { service, choose, el } = await render();

    await choose(pdf());

    expect(service.uploadFile).toHaveBeenCalledTimes(1);
    expect(service.create).not.toHaveBeenCalled();
    // What is stored is shown by its own name, since the stored one is a hash.
    expect(el.textContent).toContain('certificate.pdf');
  });

  it('saves the title, the uploaded file and both dates as one record', async () => {
    const { service, type, pickDate, choose, save } = await render();

    await type(text.title, 'Certificate of analysis');
    await choose(pdf());
    await pickDate(text.issuedAt, '2026-01-15');
    await pickDate(text.expiresAt, '2027-01-15');
    await save();

    expect(service.create).toHaveBeenCalledWith({
      title: 'Certificate of analysis',
      file: storedFile,
      link: null,
      fileKept: false,
      linkKept: false,
      issuedAt: '2026-01-15',
      expiresAt: '2027-01-15',
      productSlugs: [],
    });
  });

  describe('kept for signed-in visitors (FR-DOC-06)', () => {
    const link = 'https://example.org/register/0001';
    const box = (el: HTMLElement, label: string) =>
      [...el.querySelectorAll('label')]
        .find((l) => l.textContent?.includes(label))
        ?.querySelector<HTMLInputElement>('input[type="checkbox"]');

    it('offers each box only beside a part the document has', async () => {
      const { el, choose, typeLink } = await render();

      expect(box(el, text.fileKept)).toBeUndefined();
      expect(box(el, text.linkKept)).toBeUndefined();

      await choose(pdf());
      await typeLink(link);

      expect(box(el, text.fileKept)).toBeTruthy();
      expect(box(el, text.linkKept)).toBeTruthy();
    });

    it('saves which parts are kept', async () => {
      const { service, el, type, choose, typeLink, settle, save } =
        await render();

      await type(text.title, 'Organic certification');
      await choose(pdf());
      await typeLink(link);
      box(el, text.fileKept)?.click();
      await settle();
      await save();

      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({ fileKept: true, linkKept: false }),
      );
    });

    // A stale tick must not survive its part: the API would drop it anyway.
    it('drops the file’s tick with the file', async () => {
      const { service, el, save, settle } = await render({
        id: 'doc-1',
        existing: document({ link, fileKept: true }),
      });

      el.querySelector<HTMLButtonElement>(
        `button[aria-label="${text.removeFile}"]`,
      )?.click();
      await settle();
      await save();

      expect(service.update).toHaveBeenCalledWith(
        'doc-1',
        expect.objectContaining({ file: null, fileKept: false }),
      );
    });

    // Until a save moves it, a file is where it was stored: a kept one only
    // the API serves, a new upload at its public address.
    it('opens a stored kept file through the API, a new upload where it landed', async () => {
      const replacement = { ...storedFile, url: '/documents/bbbbbbbbbbbb.pdf' };
      const { el, choose } = await render({
        id: 'doc-1',
        existing: document({ fileKept: true }),
        upload: replacement,
      });
      const open = () =>
        el.querySelector(`a[aria-label="${text.open}"]`)?.getAttribute('href');

      expect(open()).toBe('/api/documents/aaaaaaaaaaaa.pdf');

      await choose(pdf());

      expect(open()).toBe('/documents/bbbbbbbbbbbb.pdf');
    });
  });

  describe('the link (FR-DOC-05)', () => {
    const link = 'https://example.org/register/0001';

    // A register entry is a document whether or not anyone has its PDF.
    it('saves a document that is only a link', async () => {
      const { service, type, typeLink, save } = await render();

      await type(text.title, 'Declaration of conformity');
      await typeLink(`  ${link} `);
      await save();

      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({ file: null, link }),
      );
    });

    it('saves a file and a link on the same document', async () => {
      const { service, type, typeLink, choose, save } = await render();

      await type(text.title, 'Organic certification');
      await choose(pdf());
      await typeLink(link);
      await save();

      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({ file: storedFile, link }),
      );
    });

    it('answers a link that is not a web address beside the field', async () => {
      const { service, type, typeLink, save, error } = await render();

      await type(text.title, 'Typo');
      await typeLink('example.org/register');
      await save();

      expect(error()).toBe(text.linkInvalid);
      expect(service.create).not.toHaveBeenCalled();
    });

    // Removing the file leaves the link as the whole document.
    it('removes the file of a stored document, keeping its link', async () => {
      const { service, el, save, settle } = await render({
        id: 'doc-1',
        existing: document({ link }),
      });

      el.querySelector<HTMLButtonElement>(
        `button[aria-label="${text.removeFile}"]`,
      )?.click();
      await settle();
      await save();

      expect(service.update).toHaveBeenCalledWith(
        'doc-1',
        expect.objectContaining({ file: null, link }),
      );
    });
  });

  it('refuses to save an untitled document', async () => {
    const { service, choose, save, error } = await render();

    await choose(pdf());
    await save();

    expect(error()).toBe(text.titleRequired);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('refuses to save a document with neither a file nor a link', async () => {
    const { service, type, save, error } = await render();

    await type(text.title, 'Titled but fileless');
    await save();

    expect(error()).toBe(text.fileOrLinkRequired);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('answers a backwards pair of dates without asking the server', async () => {
    const { service, type, pickDate, choose, save, error } = await render();

    await type(text.title, 'Backwards');
    await choose(pdf());
    await pickDate(text.issuedAt, '2026-05-01');
    await pickDate(text.expiresAt, '2026-04-01');
    await save();

    expect(error()).toBe(text.expiryBeforeIssue);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('reports an upload that failed and keeps the form empty of a file', async () => {
    const { choose, save, service, type, error } = await render({
      upload: new Error('network'),
    });

    await choose(pdf());
    expect(error()).toBe(text.uploadError);

    await type(text.title, 'Anything');
    await save();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('sends the products it was opened with back unchanged', async () => {
    const products = [
      { slug: 'cup', name: 'Cup', deleted: false, unpublished: false },
    ];
    const { service, save } = await render({
      id: 'doc-1',
      existing: document({ products, productCount: 1 }),
    });

    await save();

    expect(service.update).toHaveBeenCalledWith(
      'doc-1',
      expect.objectContaining({ productSlugs: ['cup'] }),
    );
  });

  it('replaces the file on an existing document, keeping its identity', async () => {
    const replacement = { ...storedFile, url: '/documents/bbbbbbbbbbbb.pdf' };
    const { service, choose, save } = await render({
      id: 'doc-1',
      existing: document(),
      upload: replacement,
    });

    await choose(pdf());
    await save();

    expect(service.update).toHaveBeenCalledWith(
      'doc-1',
      expect.objectContaining({
        title: 'Certificate of analysis',
        file: replacement,
      }),
    );
  });

  it('says so when the document is gone', async () => {
    const { el } = await render({ id: 'doc-1', existing: undefined });
    expect(el.textContent).toContain(text.notFound);
  });
});
