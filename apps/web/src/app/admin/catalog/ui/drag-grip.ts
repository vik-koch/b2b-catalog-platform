import { CdkDrag, CdkDragDrop, CdkDragHandle } from '@angular/cdk/drag-drop';
import {
  afterEveryRender,
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { fillText } from '@b2b-catalog-platform/shared/platform';
import {
  IconButton,
  IconButtonSize,
  IconButtonVariant,
} from '@b2b-catalog-platform/ui/actions/icon-button';
import { TextButton } from '@b2b-catalog-platform/ui/actions/text-button';
import { Announcer } from '@b2b-catalog-platform/ui/core/announcer';
import { RovingGroup } from '@b2b-catalog-platform/ui/core/roving-group';
import { RovingItem } from '@b2b-catalog-platform/ui/core/roving-item';
import { gripVerticalIcon } from '@b2b-catalog-platform/ui/icons/glyphs/grip-vertical';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { Popover } from '@b2b-catalog-platform/ui/overlay/popover';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';

export type GripStep = 'up' | 'down' | 'top' | 'bottom';

const gripDrops = new WeakSet<object>();

/** A drop the grip made, not a drag: the grip keeps the focus, so a list
 * that moves its own focus after a drop (the attribute grid's caret) holds
 * back. */
export function isGripDrop(drop: object): boolean {
  return gripDrops.has(drop);
}

/** A row's place among those it can trade places with, from 0. */
export interface GripPlace {
  index: number;
  count: number;
}

/** With Alt: the plain arrows move between a list's rows. Alt+Home would
 * open the browser's home page. */
const KEYS: Record<string, GripStep> = {
  ArrowUp: 'up',
  ArrowLeft: 'up',
  ArrowDown: 'down',
  ArrowRight: 'down',
};

/**
 * The handle a `cdkDrag` row is dragged by, and the way to reorder without
 * dragging: focused, Alt with an arrow key moves the row; pressed, it offers
 * the moves as buttons, to the ends too. A move reaches the list as the drop a
 * drag would make, so its `cdkDropListDropped` handler serves both; a list
 * that orders otherwise (the category tree) sets `sortsList` off, passes the
 * row's `place` and takes `moved`, the index it asks for. The new place is
 * read out.
 *
 *   <app-drag-grip recordControl size="lead" />
 */
@Component({
  selector: 'app-drag-grip',
  imports: [
    RovingGroup,
    RovingItem,
    CdkDragHandle,
    Icon,
    IconButton,
    Popover,
    TextButton,
  ],
  host: { class: 'relative inline-flex', '(keydown)': 'onMenuKey($event)' },
  template: `
    <button
      #grip
      type="button"
      cdkDragHandle
      uiIconButton
      [size]="size()"
      [variant]="variant()"
      class="cursor-grab active:cursor-grabbing"
      [attr.aria-label]="ariaLabel()"
      [title]="label() ?? text.reorder"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-disabled]="locked() || null"
      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
      (click)="toggle()"
      (keydown)="onKey($event)"
    >
      <ui-icon [glyph]="gripVerticalIcon" />
    </button>
    @if (open()) {
      <ui-popover align="start" (dismissed)="close()">
        <!-- A menu: opened, it holds the focus and the arrows; Escape and
             Tab hand both back to the grip. -->
        <div
          #menu
          role="menu"
          uiRovingGroup
          class="flex flex-col items-start gap-2 py-1"
          [attr.aria-label]="ariaLabel()"
        >
          @for (step of steps; track step) {
            <button
              type="button"
              role="menuitem"
              uiTextButton
              uiRovingItem
              class="disabled:cursor-not-allowed disabled:text-ink-disabled
                     disabled:no-underline"
              [disabled]="!canMove(step)"
              (click)="choose(step)"
            >
              {{ stepLabels[step] }}
            </button>
          }
        </div>
      </ui-popover>
    }
  `,
})
export class DragGrip {
  protected readonly gripVerticalIcon = gripVerticalIcon;
  protected readonly text = inject(ADMIN_TEXT).actions;
  protected readonly steps: GripStep[] = ['up', 'down', 'top', 'bottom'];
  protected readonly stepLabels: Record<GripStep, string> = {
    up: this.text.moveUp,
    down: this.text.moveDown,
    top: this.text.moveToTop,
    bottom: this.text.moveToBottom,
  };

  /** Overrides the shared "drag to reorder" wording. */
  readonly label = input<string | null>(null);
  /** The row's name, so its grip reads "Move …" among a list of grips. */
  readonly name = input<string | null>(null);
  readonly size = input<IconButtonSize>('sm');
  /** `overlay` for a grip drawn on a photo. */
  readonly variant = input<IconButtonVariant>('default');
  /** Off where the list orders by its own rule; then `place` and `moved`. */
  readonly sortsList = input(true);
  readonly place = input<GripPlace | null>(null);
  readonly moved = output<number>();

  /** Absent outside a drag row, as in a page's spec: the grip is then inert. */
  protected readonly drag = inject(CdkDrag, { optional: true });
  private readonly document = inject(DOCUMENT);
  private readonly announcer = inject(Announcer);
  private readonly grip = viewChild.required<ElementRef<HTMLElement>>('grip');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly injector = inject(Injector);
  protected readonly ariaLabel = computed(() => {
    const name = this.name();
    return name
      ? fillText(this.text.moveAria, { name })
      : (this.label() ?? this.text.reorder);
  });
  protected readonly open = signal(false);

  /**
   * Until then, or the next key or press, each render hands the focus to the
   * moved row's grip where it fell to the page or sits on another grip:
   * moving an element blurs what it holds, a list tracked by index moves the
   * rows through elements that stay, and a list that saves first moves only
   * when the answer comes.
   */
  private refocusUntil = 0;
  private refocus: () => HTMLElement | null | undefined = () => null;
  /** A drag ends in a click on the handle, which must not open the menu;
   * cleared after that click would have come, as not every drag ends in one. */
  private dragged = false;

  constructor() {
    this.drag?.started
      .pipe(takeUntilDestroyed())
      .subscribe(() => (this.dragged = true));
    this.drag?.ended
      .pipe(takeUntilDestroyed())
      .subscribe(() => setTimeout(() => (this.dragged = false)));
    const release = () => (this.refocusUntil = 0);
    const options = { capture: true };
    this.document.addEventListener('keydown', release, options);
    this.document.addEventListener('pointerdown', release, options);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('keydown', release, options);
      this.document.removeEventListener('pointerdown', release, options);
    });
    afterEveryRender(() => {
      if (Date.now() > this.refocusUntil) return;
      const target = this.refocus();
      const active = this.document.activeElement;
      if (!target || active === target) return;
      if (
        !active ||
        active === this.document.body ||
        active.closest('app-drag-grip')
      )
        target.focus();
    });
  }

  protected toggle(): void {
    if (this.dragged || this.locked()) return;
    this.open.update((open) => !open);
    if (!this.open()) return;
    afterNextRender(
      () =>
        this.menu()
          ?.nativeElement.querySelector<HTMLElement>('button:enabled')
          ?.focus(),
      { injector: this.injector },
    );
  }

  /** Tab leaves the menu for the grip, not for the page beyond it. */
  protected onMenuKey(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    if (!this.menu()?.nativeElement.contains(event.target as Node)) return;
    event.preventDefault();
    this.close();
  }

  protected close(): void {
    this.open.set(false);
    this.holdFocus(() => this.grip().nativeElement);
  }

  protected onKey(event: KeyboardEvent): void {
    const step = KEYS[event.key];
    if (!step || !event.altKey || event.ctrlKey || event.metaKey) return;
    // A list with keys of its own (the attribute grid) must not act on it.
    event.preventDefault();
    event.stopPropagation();
    this.move(step);
  }

  protected choose(step: GripStep): void {
    this.open.set(false);
    this.move(step);
  }

  protected canMove(step: GripStep): boolean {
    const place = this.currentPlace();
    if (!place) return false;
    return this.target(place, step) !== place.index;
  }

  private move(step: GripStep): void {
    const place = this.currentPlace();
    const drag = this.drag;
    if (!place || !drag || this.locked()) return;
    const to = this.target(place, step);
    if (to === place.index) return;
    if (this.sortsList()) {
      const list = drag.dropContainer;
      const data: unknown = drag.data;
      this.holdFocus(() => {
        const items = list.getSortedItems();
        const row =
          (data !== undefined && items.find((item) => item.data === data)) ||
          drag;
        return row.element.nativeElement.querySelector<HTMLElement>(
          'app-drag-grip button',
        );
      });
      const drop: CdkDragDrop<unknown> = {
        previousIndex: place.index,
        currentIndex: to,
        item: drag,
        container: list,
        previousContainer: list,
        isPointerOverContainer: true,
        distance: { x: 0, y: 0 },
        dropPoint: { x: 0, y: 0 },
        event: new MouseEvent('mouseup'),
      };
      gripDrops.add(drop);
      list.dropped.emit(drop);
    } else {
      this.holdFocus(() => this.grip().nativeElement);
      this.moved.emit(to);
    }
    this.announcer.announce(
      fillText(this.text.movedAria, { position: to + 1, count: place.count }),
    );
  }

  /** Read when asked: the CDK's state is no signal. */
  protected locked(): boolean {
    return !this.drag || this.drag.disabled;
  }

  private holdFocus(target: () => HTMLElement | null | undefined): void {
    this.refocus = target;
    this.refocusUntil = Date.now() + 3000;
  }

  private currentPlace(): GripPlace | null {
    const given = this.place();
    if (given) return given;
    if (!this.drag) return null;
    const items = this.drag.dropContainer?.getSortedItems() ?? [];
    const index = items.indexOf(this.drag);
    return index < 0 ? null : { index, count: items.length };
  }

  private target({ index, count }: GripPlace, step: GripStep): number {
    switch (step) {
      case 'up':
        return Math.max(0, index - 1);
      case 'down':
        return Math.min(count - 1, index + 1);
      case 'top':
        return 0;
      case 'bottom':
        return count - 1;
    }
  }
}
