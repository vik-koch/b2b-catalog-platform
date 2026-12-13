import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

const TABBABLE =
  'a[href], button, input, select, textarea, [contenteditable], [tabindex]';
/** The tab index an outer group took away, to hand back when its item is
 * active again; `''` where the element had none of its own. */
const SAVED = 'data-roving-tabindex';

/**
 * A run of like things as one stop on the way through the page: Tab lands on
 * one item's entry and leaves the run after that item, the arrows move between
 * items, Home and End go to the ends. Left and Right step through the run;
 * Up and Down go to the nearest item on the row above or below, so a grid that
 * wraps works at any width.
 *
 * An item is a `uiRovingItem`, either the control itself or a box of controls
 * (a product card, a list's row) entered at the one marked
 * `data-roving-entry`, else at its first: the rest are reached by Tab from the
 * entry, and leave the tab order while another item is active. Groups nest;
 * an inner group's items count as its box's controls.
 *
 * The item last focused stays the entry, else the `current` one, else the
 * first; the arrows pass over a disabled item and one folded away. Arrowing
 * onto a radio checks it, as a native radio group does; `followFocus` presses
 * any entry arrowed onto, for a switch of views made of links. Where the
 * focused control leaves the page with its item, the item now in its place
 * takes the focus, else the last.
 * Browser-only: before hydration every control is a stop.
 */
@Directive({
  selector: '[uiRovingGroup]',
  host: {
    'data-roving-group': '',
    '(keydown)': 'onKey($event)',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class RovingGroup {
  readonly followFocus = input(false);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private chosen: Element | null = null;
  private queued = false;
  /** The control holding the focus and its item's place, for a rescue when
   * it is removed: a removed control's focus drops to <body>. */
  private focused: {
    control: Element;
    at: number;
    /** A group inside, which rescues its own item's control. */
    inner: Element | null;
  } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.sync();
      // Items come and go with the list, `current` moves with a choice, and
      // a value can be disabled by another's.
      const observer = new MutationObserver(() => this.queueSync());
      observer.observe(this.host, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-roving-current', 'disabled'],
      });
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected onFocusIn(event: FocusEvent): void {
    const item = this.itemOf(event.target);
    const target = event.target;
    if (item && target instanceof Element) {
      const group = target.parentElement?.closest('[data-roving-group]');
      this.focused = {
        control: target,
        at: this.items().indexOf(item),
        inner: group && group !== this.host ? group : null,
      };
    } else {
      this.focused = null;
    }
    if (item && item !== this.chosen) {
      this.chosen = item;
      this.sync();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    if (to) {
      this.focused = null;
      return;
    }
    // Focus to nowhere: a click on the page, or a removal, which the
    // observer sees after this.
    const from = event.target as Element;
    queueMicrotask(() => {
      if (from.isConnected && this.focused?.control === from)
        this.focused = null;
    });
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const items = this.items();
    const from = items.find((item) => entryOf(item) === event.target);
    if (!from) return;
    const shown = items.filter(
      (item) => item === from || (enabled(item) && visible(item)),
    );
    const at = shown.indexOf(from);
    let to: Element | undefined;
    switch (event.key) {
      case 'ArrowLeft':
        to = shown[at - 1];
        break;
      case 'ArrowRight':
        to = shown[at + 1];
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        to = nearestRow(shown, from, event.key === 'ArrowDown');
        break;
      case 'Home':
        to = shown[0];
        break;
      case 'End':
        to = shown[shown.length - 1];
        break;
      default:
        return;
    }
    // Also where nothing lies that way: a radio would check its neighbour,
    // a link would scroll the page.
    event.preventDefault();
    if (!to) return;
    const entry = entryOf(to) as HTMLElement;
    entry.focus();
    if (entry instanceof HTMLInputElement && entry.type === 'radio') {
      if (!entry.checked) entry.click();
    } else if (this.followFocus() && !to.hasAttribute('data-roving-current')) {
      entry.click();
    }
  }

  private queueSync(): void {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      this.sync();
      this.rescue();
    });
  }

  private rescue(): void {
    const lost = this.focused;
    if (!lost || lost.control.isConnected) return;
    this.focused = null;
    if (lost.inner?.isConnected) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const shown = this.items().filter((item) => enabled(item) && visible(item));
    const to = shown[Math.min(lost.at, shown.length - 1)];
    if (to) (entryOf(to) as HTMLElement).focus();
  }

  /** One entry at 0, the rest of the run out of the tab order. */
  private sync(): void {
    const items = this.items();
    if (this.chosen && (!items.includes(this.chosen) || !enabled(this.chosen)))
      this.chosen = null;
    const active =
      this.chosen ??
      items.find(
        (item) => item.hasAttribute('data-roving-current') && enabled(item),
      ) ??
      items.find(enabled);
    for (const item of items) {
      const entry = entryOf(item);
      // Marked, so a first control taken as the entry stays it once its own
      // index reads as out of the tab order.
      entry.setAttribute('data-roving-entry', '');
      setTabIndex(entry, item === active ? '0' : '-1');
      for (const control of item.querySelectorAll(TABBABLE)) {
        if (control === entry) continue;
        if (item === active) {
          const saved = control.getAttribute(SAVED);
          if (saved === null) continue;
          control.removeAttribute(SAVED);
          if (saved === '') control.removeAttribute('tabindex');
          else control.setAttribute('tabindex', saved);
        } else if (!control.hasAttribute(SAVED)) {
          control.setAttribute(SAVED, control.getAttribute('tabindex') ?? '');
          control.setAttribute('tabindex', '-1');
        }
      }
    }
  }

  /** This group's own items, in page order; not those of a group inside. */
  private items(): Element[] {
    return [...this.host.querySelectorAll('[data-roving-item]')].filter(
      (item) =>
        item.parentElement?.closest('[data-roving-group]') === this.host,
    );
  }

  private itemOf(target: EventTarget | null): Element | null {
    if (!(target instanceof Element)) return null;
    for (
      let item = target.closest('[data-roving-item]');
      item;
      item = item.parentElement?.closest('[data-roving-item]') ?? null
    ) {
      if (item.parentElement?.closest('[data-roving-group]') === this.host)
        return item;
    }
    return null;
  }
}

const enabled = (item: Element) => !entryOf(item).matches(':disabled');

/** Not under a folded list, which is `invisible`, nor laid out of sight. */
function visible(item: Element): boolean {
  const entry = entryOf(item);
  return (
    entry.getClientRects().length > 0 &&
    getComputedStyle(entry).visibility !== 'hidden'
  );
}

function entryOf(item: Element): Element {
  const own = (element: Element) =>
    element.closest('[data-roving-item]') === item;
  for (const entry of item.querySelectorAll('[data-roving-entry]')) {
    if (own(entry)) return entry;
  }
  if (item.matches(TABBABLE)) return item;
  for (const control of item.querySelectorAll(TABBABLE)) {
    // Out of the tab order by design, not by a group: a link the entry
    // repeats.
    const designedOut =
      control.getAttribute('tabindex') === '-1' && !control.hasAttribute(SAVED);
    if (own(control) && !designedOut) return control;
  }
  return item;
}

/** Inside an outer group's inactive item the index waits in `SAVED`, so this
 * group does not hand back a stop the outer one took. */
function setTabIndex(element: Element, value: string): void {
  if (element.hasAttribute(SAVED)) element.setAttribute(SAVED, value);
  else element.setAttribute('tabindex', value);
}

/** The item on the next row that way whose middle lies closest across. */
function nearestRow(
  items: Element[],
  from: Element,
  down: boolean,
): Element | undefined {
  const at = from.getBoundingClientRect();
  const middle = at.left + at.width / 2;
  const boxes = items.map((item) => ({
    item,
    box: item.getBoundingClientRect(),
  }));
  const beyond = boxes.filter(({ box }) =>
    down ? box.top >= at.bottom - 1 : box.bottom <= at.top + 1,
  );
  if (!beyond.length) return undefined;
  const rowTop = down
    ? Math.min(...beyond.map(({ box }) => box.top))
    : Math.max(...beyond.map(({ box }) => box.top));
  const row = beyond.filter(({ box }) => Math.abs(box.top - rowTop) < 8);
  const across = ({ box }: { box: DOMRect }) =>
    Math.abs(box.left + box.width / 2 - middle);
  return row.reduce((best, next) => (across(next) < across(best) ? next : best))
    .item;
}
