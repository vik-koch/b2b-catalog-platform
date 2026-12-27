import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CatalogImage } from '@b2b-catalog-platform/shared/core/catalog';

import {
  provideUiText,
  SHARED_TEXT,
} from '../../../platform/config/shared-text';
import { defaultSharedText } from '../../../platform/config/shared-text.fixture';
import { STOREFRONT_TEXT } from '../../../platform/config/storefront-text';
import { defaultStorefrontText } from '../../../platform/config/storefront-text.fixture';
import { TileGallery } from './tile-gallery';

const img = (n: number): CatalogImage => ({
  full: `https://img.example/full/${n}.jpg`,
  thumb: `https://img.example/thumb/${n}.jpg`,
});

function render(images: CatalogImage[]): ComponentFixture<TileGallery> {
  TestBed.configureTestingModule({
    imports: [TileGallery],
    providers: [
      provideUiText(),
      provideRouter([]),
      { provide: STOREFRONT_TEXT, useValue: defaultStorefrontText },
      { provide: SHARED_TEXT, useValue: defaultSharedText },
    ],
  });
  const fixture = TestBed.createComponent(TileGallery);
  fixture.componentRef.setInput('images', images);
  fixture.componentRef.setInput('link', ['/product', 'p1']);
  fixture.componentRef.setInput('productName', 'Test product');
  fixture.detectChanges();
  return fixture;
}

/** A touch event carrying just the one coordinate the component reads. */
function touchEvent(type: string, clientX: number): Event {
  const event = new Event(type);
  Object.defineProperty(event, 'changedTouches', { value: [{ clientX }] });
  return event;
}

/** The photos rendered, each by its source: an unrevealed one has no
 * element, so position says nothing. */
function rendered(f: ComponentFixture<TileGallery>): HTMLImageElement[] {
  return [...(f.nativeElement as HTMLElement).querySelectorAll('img')];
}

/** Index, among the images given, of the one on show (opacity-100). */
function activeIndex(f: ComponentFixture<TileGallery>): number {
  const shown = rendered(f).find((el) => el.classList.contains('opacity-100'));
  const thumbs = f.componentInstance.images().map((image) => image.thumb);
  return shown ? thumbs.indexOf(shown.getAttribute('src') ?? '') : -1;
}

/** Hovering warms the second photo, so two are rendered. */
function revealSecond(f: ComponentFixture<TileGallery>): void {
  (f.nativeElement as HTMLElement)
    .querySelector('a')
    ?.dispatchEvent(new PointerEvent('pointerenter'));
  f.detectChanges();
}

describe('TileGallery', () => {
  it('links to the product and shows the first image', () => {
    const f = render([img(1), img(2), img(3)]);
    const root = f.nativeElement as HTMLElement;

    expect(root.querySelector('a')?.getAttribute('href')).toBe('/product/p1');
    expect(activeIndex(f)).toBe(0);
  });

  it('drops the gaps between the marks once they would outgrow the photo', () => {
    const marks = (count: number) => {
      TestBed.resetTestingModule();
      const f = render(Array.from({ length: count }, (_, n) => img(n)));
      return (f.nativeElement as HTMLElement).querySelector(
        'a > [aria-hidden="true"]',
      );
    };

    expect(marks(20)?.classList).toContain('gap-1');
    expect(marks(60)?.classList).not.toContain('gap-1');
    expect(marks(60)?.childElementCount).toBe(60);
  });

  it('shows the placeholder instead of an image when there are none', () => {
    const f = render([]);
    const root = f.nativeElement as HTMLElement;

    expect(root.querySelector('a')?.getAttribute('href')).toBe('/product/p1');
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('ui-image-placeholder')).not.toBeNull();
    // Named by the placeholder, whose name says what it shows.
    expect(root.querySelector('a')?.hasAttribute('aria-label')).toBe(false);
  });

  it('swaps a failed image for the placeholder in its slot', () => {
    const f = render([img(1), img(2)]);
    const root = f.nativeElement as HTMLElement;
    revealSecond(f);

    root.querySelectorAll('img')[0].dispatchEvent(new Event('error'));
    f.detectChanges();

    // One slot became a placeholder; the other image is still present.
    expect(root.querySelectorAll('img')).toHaveLength(1);
    expect(root.querySelector('ui-image-placeholder')).not.toBeNull();
  });

  it('scrubs to the image under the cursor on mouse move', () => {
    const f = render([img(1), img(2), img(3)]);
    const anchor = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLAnchorElement;
    anchor.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;

    // 60% across a 3-image strip → the middle image (index 1).
    anchor.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 60, pointerType: 'mouse' }),
    );
    f.detectChanges();
    expect(activeIndex(f)).toBe(1);

    anchor.dispatchEvent(
      new PointerEvent('pointerleave', { pointerType: 'mouse' }),
    );
    f.detectChanges();
    expect(activeIndex(f)).toBe(0);
  });

  /** The extra copies sit at opacity 0, which does not stop a download, so
   * rendering them up front would fetch every photo to show one per product.
   * Nor may one carry an empty src: that fires error and marks it broken. */
  it('renders only the images that have been revealed', () => {
    const f = render([img(1), img(2), img(3)]);

    expect(rendered(f).map((el) => el.getAttribute('src'))).toEqual([
      img(1).thumb,
    ]);
    expect(
      (f.nativeElement as HTMLElement).querySelectorAll('ui-image-placeholder'),
    ).toHaveLength(0);
  });

  it('reveals the next image when a pointer enters the tile', () => {
    const f = render([img(1), img(2), img(3)]);
    const anchor = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLAnchorElement;

    anchor.dispatchEvent(new PointerEvent('pointerenter'));
    f.detectChanges();

    // The one after the current, so the fade has something to show; the third
    // stays unfetched until the gesture actually reaches it.
    expect(rendered(f).map((el) => el.getAttribute('src'))).toEqual([
      img(1).thumb,
      img(2).thumb,
    ]);
  });

  it('reveals an image when a swipe selects it', () => {
    const f = render([img(1), img(2), img(3)]);
    const anchor = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLAnchorElement;

    anchor.dispatchEvent(touchEvent('touchstart', 200));
    anchor.dispatchEvent(touchEvent('touchend', 100));
    f.detectChanges();

    expect(activeIndex(f)).toBe(1);
    expect(rendered(f).map((el) => el.getAttribute('src'))).toContain(
      img(2).thumb,
    );
  });

  /**
   * A touch pointer fires pointerleave *before* the touchend that ends the
   * swipe. While that reset the selection, every swipe restarted from image 0
   * and the third image was unreachable.
   */
  it('keeps stepping forward across successive touch swipes', () => {
    const f = render([img(1), img(2), img(3)]);
    const anchor = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLAnchorElement;

    const swipeLeft = () => {
      anchor.dispatchEvent(touchEvent('touchstart', 200));
      anchor.dispatchEvent(
        new PointerEvent('pointerleave', { pointerType: 'touch' }),
      );
      anchor.dispatchEvent(touchEvent('touchend', 100));
      f.detectChanges();
    };

    swipeLeft();
    expect(activeIndex(f)).toBe(1);

    swipeLeft();
    expect(activeIndex(f)).toBe(2);
  });

  it('renders a progress segment per image when there is more than one', () => {
    const root = render([img(1), img(2), img(3)]).nativeElement as HTMLElement;

    expect(root.querySelectorAll('span').length).toBe(3);
  });

  it('renders no progress segments for a single image', () => {
    const root = render([img(1)]).nativeElement as HTMLElement;

    expect(root.querySelectorAll('span').length).toBe(0);
  });

  it('waits for the viewport unless told it leads the page', () => {
    const f = render([img(1), img(2)]);
    revealSecond(f);
    const imgs = () => rendered(f);
    expect(imgs().map((el) => el.getAttribute('loading'))).toEqual([
      'lazy',
      'lazy',
    ]);

    f.componentRef.setInput('priority', 'high');
    f.detectChanges();
    // Fetched with the page, and only the photo on show jumps the queue.
    expect(imgs().map((el) => el.getAttribute('loading'))).toEqual([
      null,
      null,
    ]);
    expect(imgs().map((el) => el.getAttribute('fetchpriority'))).toEqual([
      'high',
      null,
    ]);
  });
});

describe('TileGallery labels (FR-CAT-11)', () => {
  const shot = (n: number, variant: string | null) => ({
    ...img(n),
    variant,
  });

  function renderLabeled(labels = true): ComponentFixture<TileGallery> {
    const f = render([shot(1, null), shot(2, 'Speckled off-white')]);
    f.componentRef.setInput('labels', labels);
    f.detectChanges();
    return f;
  }

  const label = (f: ComponentFixture<TileGallery>) =>
    (f.nativeElement as HTMLElement)
      .querySelector('[data-variant-label].opacity-100')
      ?.textContent?.trim() ?? null;

  it('names the variant of the picture on show, and nothing over a range shot', () => {
    const f = renderLabeled();
    expect(label(f)).toBeNull();

    const link = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLElement;
    link.dispatchEvent(touchEvent('touchstart', 200));
    link.dispatchEvent(touchEvent('touchend', 100));
    f.detectChanges();

    expect(label(f)).toBe('Speckled off-white');
  });

  it('names the variant in the picture’s text alternative', () => {
    const f = renderLabeled();
    revealSecond(f);
    const alts = rendered(f).map((image) => image.alt);

    expect(alts).toEqual(['Test product', 'Test product — Speckled off-white']);
  });

  it('prints no label where the photo is too small to carry one', () => {
    const f = renderLabeled(false);

    const link = (f.nativeElement as HTMLElement).querySelector(
      'a',
    ) as HTMLElement;
    link.dispatchEvent(touchEvent('touchstart', 200));
    link.dispatchEvent(touchEvent('touchend', 100));
    f.detectChanges();

    expect(label(f)).toBeNull();
  });
});
