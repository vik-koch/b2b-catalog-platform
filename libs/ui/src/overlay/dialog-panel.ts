import { isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
} from '@angular/core';

const base = `m-auto max-h-[calc(100%-2rem)] overflow-y-auto rounded-lg border
              border-edge bg-surface-subtle p-6 text-ink shadow-xl
              backdrop:bg-ink/50`;

/**
 * Each width keeps a gutter from the viewport inside the size, not as a
 * margin, which would fight the top layer's centring.
 */
const widths = {
  /** A question and two answers. */
  md: 'w-[min(28rem,calc(100%-2rem))]',
  /** A short list to read. */
  lg: 'w-[min(32rem,calc(100%-2rem))]',
  /** Something with a picture in it. */
  xl: 'w-[min(42rem,calc(100%-2rem))]',
} as const;

/**
 * A native <dialog> opened as a modal: showModal() owns the focus trap,
 * Escape and the backdrop. Its host closes it by removing it (`@if` or
 * destroying the component), so this opens it once drawn and hands the focus
 * back to the control that had it. The width is an input, not a caller's
 * class: two widths on one element would be decided by stylesheet order.
 *
 *   @if (open()) {
 *     <dialog uiDialogPanel size="lg" (cancel)="open.set(false)">…</dialog>
 *   }
 *
 * The first control takes the focus, or the one marked `autofocus`.
 */
@Directive({
  selector: 'dialog[uiDialogPanel]',
  host: { '[class]': 'classes()' },
})
export class DialogPanel {
  readonly size = input<keyof typeof widths>('md');
  /** Drawn but not shown yet: a dialog that would open at a loading size. */
  readonly held = input(false);

  protected readonly classes = computed(() => `${base} ${widths[this.size()]}`);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const dialog =
      inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
    let opener: HTMLElement | null = null;

    afterRenderEffect(() => {
      if (this.held() || opener) return;
      opener =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : document.body;
      dialog.showModal();
    });

    // close() restores the focus, removal does not: it drops to <body>. The
    // DOM may be gone already when this runs, so both are handled. Escape
    // closed it natively first, and then the focus is already back.
    inject(DestroyRef).onDestroy(() => {
      if (!opener) return;
      if (dialog.isConnected && dialog.open) {
        dialog.close();
        return;
      }
      const lost =
        document.activeElement === null ||
        document.activeElement === document.body;
      if (lost && opener !== document.body && opener.isConnected) {
        opener.focus();
      }
    });
  }
}
