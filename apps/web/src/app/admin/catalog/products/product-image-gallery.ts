import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import {
  PRODUCT_IMAGES_MAX,
  ProductImageInput,
  ProductVariantInput,
} from '@b2b-catalog-platform/shared/admin/catalog';
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  fillText,
} from '@b2b-catalog-platform/shared/platform';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { delayedLoading } from '@b2b-catalog-platform/ui/core/delayed-loading';
import { RovingGroup } from '@b2b-catalog-platform/ui/core/roving-group';
import { RovingItem } from '@b2b-catalog-platform/ui/core/roving-item';
import { ErrorText } from '@b2b-catalog-platform/ui/fields/error-text';
import { FieldLabel } from '@b2b-catalog-platform/ui/fields/field-label';
import { cropIcon } from '@b2b-catalog-platform/ui/icons/glyphs/crop';
import { imagePlusIcon } from '@b2b-catalog-platform/ui/icons/glyphs/image-plus';
import { trash2Icon } from '@b2b-catalog-platform/ui/icons/glyphs/trash-2';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { DropZone } from '@b2b-catalog-platform/ui/inputs/drop-zone';
import { FileTarget } from '@b2b-catalog-platform/ui/inputs/file-target';
import { Input } from '@b2b-catalog-platform/ui/inputs/input';
import { SelectInput } from '@b2b-catalog-platform/ui/inputs/select-input';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { ImageFramerService } from '../../platform/media/image-framer.service';
import { ADMIN_CATALOG_TEXT } from '../catalog-text';
import { DragGrip } from '../ui/drag-grip';
import { CatalogUploadsService } from '../uploads/catalog-uploads.service';

/**
 * The product's pictures in display order (FR-CAT-04/05). One new picture
 * opens in the framer first; several were prepared elsewhere and go up as
 * they are. The photo is the drag handle, so the variant picker under it
 * (FR-CAT-11) does not start a drag.
 */
@Component({
  selector: 'app-product-image-gallery',
  imports: [
    IconButton,
    RovingGroup,
    RovingItem,
    Icon,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    FieldLabel,
    FileTarget,
    Input,
    SelectInput,
    ErrorText,
    DropZone,
    DragGrip,
  ],
  template: `
    <fieldset class="max-w-xl">
      <legend uiFieldLabel>{{ text.heading }}</legend>

      <ul
        uiRovingGroup
        class="flex flex-wrap items-stretch gap-3.5"
        cdkDropList
        cdkDropListOrientation="mixed"
        (cdkDropListDropped)="onDrop($event)"
      >
        @for (image of value(); track image.thumb) {
          <li
            cdkDrag
            uiRovingItem
            [cdkDragData]="image"
            class="flex w-26 flex-col gap-1.5"
          >
            <!-- A caret, not a full-size box: it reads as "drops here". -->
            <div
              *cdkDragPlaceholder
              class="h-26 w-1 self-center rounded-full bg-primary"
            ></div>
            <!-- Unclipped, so the grip's menu can hang below; the photo and
                 the bar round their own corners. -->
            <div
              cdkDragHandle
              class="relative size-26 cursor-grab rounded-md border
                     border-edge bg-white
                     active:cursor-grabbing"
              [attr.aria-label]="adminText.actions.reorder"
            >
              <img
                [src]="image.thumb"
                alt=""
                class="pointer-events-none size-full rounded-md bg-white
                       object-contain"
              />
              <!-- Its buttons ring in white: primary is lost on the dark bar. -->
              <div
                class="absolute inset-x-0 bottom-0 flex justify-between
                       rounded-b-md bg-black/45 p-1"
              >
                <app-drag-grip variant="overlay" />
                <span class="flex">
                  <button
                    type="button"
                    uiIconButton
                    variant="overlay"
                    [attr.aria-label]="text.reframe"
                    [title]="text.reframe"
                    [disabled]="uploading()"
                    (click)="reframe(image)"
                  >
                    <ui-icon [glyph]="cropIcon" />
                  </button>
                  <button
                    type="button"
                    uiIconButton
                    variant="overlay"
                    [attr.aria-label]="actionText.remove"
                    (click)="remove($index)"
                  >
                    <ui-icon [glyph]="trash2Icon" />
                  </button>
                </span>
              </div>
            </div>
            @if (variants().length) {
              <ui-select-input size="sm">
                <select
                  uiInput
                  size="sm"
                  class="w-full truncate"
                  [attr.aria-label]="text.variantAria"
                  [title]="variantName(image.variantId)"
                  (change)="setVariant($index, $any($event.target).value)"
                >
                  <option value="" [selected]="!image.variantId">
                    {{ text.noVariant }}
                  </option>
                  @for (variant of variants(); track variant.id) {
                    <option
                      [value]="variant.id"
                      [selected]="variant.id === image.variantId"
                    >
                      {{ variant.name }}
                    </option>
                  }
                </select>
              </ui-select-input>
            }
          </li>
        }

        @if (room() > 0) {
          <li>
            <input
              #fileInput
              type="file"
              class="hidden"
              [accept]="accept"
              multiple
              (change)="onFiles($event)"
            />
            <button
              type="button"
              [uiFileTarget]="accept"
              [fileTargetMultiple]="true"
              uiDropZone
              class="size-26"
              [disabled]="uploading()"
              (click)="fileInput.click()"
              (filesReceived)="upload($event)"
            >
              <ui-icon [glyph]="imagePlusIcon" class="size-6" />
              <span class="text-xs">
                {{ showUploading() ? adminText.upload.progress : text.add }}
              </span>
            </button>
          </li>
        }
      </ul>

      @if (room() <= 0) {
        <p class="mt-3 text-xs text-ink-subtle">{{ limitLabel }}</p>
      }

      @if (error()) {
        <p uiErrorText class="mt-2" role="alert">{{ error() }}</p>
      }
    </fieldset>
  `,
})
export class ProductImageGallery {
  protected readonly cropIcon = cropIcon;
  protected readonly imagePlusIcon = imagePlusIcon;
  protected readonly trash2Icon = trash2Icon;
  private readonly uploads = inject(CatalogUploadsService);
  private readonly framer = inject(ImageFramerService);
  protected readonly text = inject(ADMIN_CATALOG_TEXT).products.editor.images;
  protected readonly adminText = inject(ADMIN_TEXT);
  protected readonly actionText = inject(SHARED_TEXT).actions;
  protected readonly accept = ACCEPTED_IMAGE_MIME_TYPES.join(',');

  readonly value = input.required<ProductImageInput[]>();
  /** The variants a picture may show; none hides the picker. */
  readonly variants = input<readonly ProductVariantInput[]>([]);
  readonly valueChange = output<ProductImageInput[]>();

  /** How many more pictures the product can take. */
  protected readonly room = computed(
    () => PRODUCT_IMAGES_MAX - this.value().length,
  );
  protected readonly limitLabel = fillText(this.text.limit, {
    count: PRODUCT_IMAGES_MAX,
  });

  protected readonly uploading = signal(false);
  /** The tile stops taking files at once; its words wait out a quick upload. */
  protected readonly showUploading = delayedLoading(this.uploading);
  protected readonly error = signal<string | null>(null);

  protected async onFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // allow re-selecting the same file
    await this.upload(files);
  }

  protected async upload(files: File[]): Promise<void> {
    if (files.length === 1 && files[0].type !== 'image/gif') {
      const framed = await this.frameNew(files[0]);
      if (!framed) return;
      files = [framed];
    }
    if (files.length === 0) return;
    const fitting = files.slice(0, Math.max(0, this.room()));
    this.uploading.set(true);
    this.error.set(null);
    try {
      const uploaded: ProductImageInput[] = [];
      for (const file of fitting) {
        const stored = await this.uploads.uploadImage(file);
        uploaded.push({ ...stored, variantId: null });
      }
      this.valueChange.emit([...this.value(), ...uploaded]);
      if (fitting.length < files.length) this.error.set(this.text.leftOut);
    } catch {
      this.error.set(this.adminText.upload.error);
    } finally {
      this.uploading.set(false);
    }
  }

  /** A canvas draws one frame of an animation, so a GIF never reaches here. */
  private async frameNew(file: File): Promise<File | null> {
    const src = URL.createObjectURL(file);
    try {
      const answer = await this.framer.frame(src, true);
      if (answer === 'original') return file;
      return answer && new File([answer], 'framed.jpg', { type: answer.type });
    } finally {
      URL.revokeObjectURL(src);
    }
  }

  /** From its `full`, in place; the old files go with the unreferenced-upload
   * clean-up. */

  protected async reframe(image: ProductImageInput): Promise<void> {
    const answer = await this.framer.frame(image.full, false);
    if (!(answer instanceof Blob)) return;
    this.uploading.set(true);
    this.error.set(null);
    try {
      const stored = await this.uploads.uploadImage(
        new File([answer], 'framed.jpg', { type: answer.type }),
      );
      this.valueChange.emit(
        this.value().map((each) =>
          each.thumb === image.thumb ? { ...each, ...stored } : each,
        ),
      );
    } catch {
      this.error.set(this.adminText.upload.error);
    } finally {
      this.uploading.set(false);
    }
  }

  protected remove(index: number): void {
    this.error.set(null);
    this.valueChange.emit(this.value().filter((_, i) => i !== index));
  }

  /** The picker's tooltip: its own box shortens a long name to a word. */
  protected variantName(id: string | null): string {
    return (
      this.variants().find((variant) => variant.id === id)?.name ??
      this.text.noVariant
    );
  }

  protected setVariant(index: number, variantId: string): void {
    this.valueChange.emit(
      this.value().map((image, i) =>
        i === index ? { ...image, variantId: variantId || null } : image,
      ),
    );
  }

  protected onDrop(event: CdkDragDrop<ProductImageInput[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const images = [...this.value()];
    moveItemInArray(images, event.previousIndex, event.currentIndex);
    this.valueChange.emit(images);
  }
}
