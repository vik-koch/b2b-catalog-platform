import { TestBed } from '@angular/core/testing';

import {
  PRODUCT_IMAGES_MAX,
  ProductImageInput,
} from '@b2b-catalog-platform/shared/admin/catalog';
import { fillText } from '@b2b-catalog-platform/shared/platform';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { defaultAdminText } from '../../../platform/config/admin-text.fixture';
import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { ImageFramerService } from '../../platform/media/image-framer.service';
import { defaultAdminCatalogText } from '../catalog-text.fixture';
import { CatalogUploadsService } from '../uploads/catalog-uploads.service';
import { ProductImageGallery } from './product-image-gallery';

const text = defaultAdminCatalogText.products.editor.images;
const limit = fillText(text.limit, { count: PRODUCT_IMAGES_MAX });

const pictures = (count: number): ProductImageInput[] =>
  Array.from({ length: count }, (_, n) => ({
    full: `/media/full-${n}.webp`,
    thumb: `/media/thumb-${n}.webp`,
    variantId: null,
  }));

const file = (name: string) => new File(['x'], name, { type: 'image/png' });

async function render(count: number) {
  const uploadImage = vi.fn(async (sent: File) => ({
    full: `/media/${sent.name}-full.webp`,
    thumb: `/media/${sent.name}-thumb.webp`,
  }));
  TestBed.configureTestingModule({
    imports: [ProductImageGallery],
    providers: [
      provideUiText(),
      { provide: ADMIN_TEXT, useValue: defaultAdminText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
      { provide: CatalogUploadsService, useValue: { uploadImage } },
      // Several files at once skip the framer.
      { provide: ImageFramerService, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(ProductImageGallery);
  fixture.componentRef.setInput('value', pictures(count));
  fixture.componentInstance.valueChange.subscribe((next) =>
    fixture.componentRef.setInput('value', next),
  );
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;

  return {
    el,
    uploadImage,
    count: () => fixture.componentInstance.value().length,
    choose: async (...files: File[]) => {
      const input = el.querySelector<HTMLInputElement>('input[type="file"]');
      if (!input) throw new Error('no file input');
      Object.defineProperty(input, 'files', { value: files });
      input.dispatchEvent(new Event('change'));
      await vi.waitFor(() =>
        expect(uploadImage.mock.calls.length).toBeGreaterThan(0),
      );
      await fixture.whenStable();
    },
    removeFirst: async () => {
      el.querySelector<HTMLElement>(
        `[aria-label="${defaultSharedText.actions.remove}"]`,
      )?.click();
      await fixture.whenStable();
    },
  };
}

describe('ProductImageGallery', () => {
  it('takes more pictures up to the limit, then says so instead', async () => {
    const gallery = await render(PRODUCT_IMAGES_MAX - 2);
    expect(gallery.el.textContent).not.toContain(limit);

    await gallery.choose(file('a'), file('b'));

    expect(gallery.count()).toBe(PRODUCT_IMAGES_MAX);
    expect(gallery.el.textContent).toContain(limit);
    expect(gallery.el.textContent).not.toContain(text.leftOut);
    expect(gallery.el.querySelector('input[type="file"]')).toBeNull();
  });

  it('uploads the files that fit and says the rest were left out', async () => {
    const gallery = await render(PRODUCT_IMAGES_MAX - 2);

    await gallery.choose(file('a'), file('b'), file('c'));

    expect(gallery.uploadImage).toHaveBeenCalledTimes(2);
    expect(gallery.count()).toBe(PRODUCT_IMAGES_MAX);
    expect(gallery.el.querySelector('[role="alert"]')?.textContent).toContain(
      text.leftOut,
    );
  });

  it('takes pictures again once one is removed', async () => {
    const gallery = await render(PRODUCT_IMAGES_MAX);

    await gallery.removeFirst();

    expect(gallery.count()).toBe(PRODUCT_IMAGES_MAX - 1);
    expect(gallery.el.textContent).not.toContain(limit);
    expect(gallery.el.querySelector('input[type="file"]')).not.toBeNull();
  });
});
