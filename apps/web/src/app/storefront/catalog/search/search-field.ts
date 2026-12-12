import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  PLATFORM_ID,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  NavigationSkipped,
  Router,
  RouterLink,
} from '@angular/router';
import { filter } from 'rxjs';

import {
  pieceFloor,
  ProductListItem,
} from '@b2b-catalog-platform/shared/core/catalog';
import {
  fillText,
  SEARCH_QUERY_MAX_LENGTH,
} from '@b2b-catalog-platform/shared/platform';
import { SearchCategory } from '@b2b-catalog-platform/shared/storefront/catalog';
import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Frame } from '@b2b-catalog-platform/ui/content/frame';
import { ImagePlaceholder } from '@b2b-catalog-platform/ui/content/image-placeholder';
import { WarningNote } from '@b2b-catalog-platform/ui/content/warning-note';
import { brokenImages } from '@b2b-catalog-platform/ui/core/broken-images';
import { debounced } from '@b2b-catalog-platform/ui/core/debounced';
import { chevronRightIcon } from '@b2b-catalog-platform/ui/icons/glyphs/chevron-right';
import { circleCheckIcon } from '@b2b-catalog-platform/ui/icons/glyphs/circle-check';
import { searchIcon } from '@b2b-catalog-platform/ui/icons/glyphs/search';
import { shoppingBasketIcon } from '@b2b-catalog-platform/ui/icons/glyphs/shopping-basket';
import { xIcon } from '@b2b-catalog-platform/ui/icons/glyphs/x';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';
import { HighlightedLine } from '@b2b-catalog-platform/ui/suggest/highlighted-line';

import {
  CartAddResult,
  ProductCart,
} from '../../../core/catalog/buying/product-cart';
import { useProductUnits } from '../../../core/catalog/buying/product-units-view';
import { SHARED_CATALOG_TEXT } from '../../../core/catalog/catalog-text';
import { SearchCounter } from '../../../core/catalog/search-counter';
import { AlternateLayout } from '../../../platform/alternate-layout';
import { currentUrl } from '../../../platform/current-url';
import { MatchSegmentsPipe } from '../../../platform/search/match-segments.pipe';
import { MobileSearch } from '../../platform/mobile-search';
import { STOREFRONT_CATALOG_TEXT } from '../catalog-text';
import { CategoryChip } from '../ui/category-chip';
import { CatalogSearchService } from './catalog-search.service';

/** Long enough that a fast typist produces one request per word rather than
 * one per letter, short enough that a pause feels answered immediately. */
const SUGGEST_DEBOUNCE_MS = 200;

/** What the panel shows; also its answer while nothing is being asked. */
type Suggestions = { items: ProductListItem[]; categories: SearchCategory[] };
const NONE: Suggestions = { items: [], categories: [] };

/** Ids are per instance: the header renders the field twice (inline, and in
 * the mobile panel), and a shared id points `aria-controls` at the wrong
 * list. */
let nextId = 0;

/**
 * The search field (FR-SEARCH-01): a real `<form>` and `search` input, so
 * Enter submits to `/search?q=…` without JavaScript too. With it, also a
 * combobox (FR-SEARCH-05) offering matching products; Enter still submits
 * the query while no suggestion is selected.
 *
 * A row has picture, price (FR-SEARCH-06) and an add button; unit, quantity,
 * note and counterparts are the cart page's. Two actions per row make it a
 * grid, not a listbox, which may not hold a button. The caret stays in the
 * field: arrows walk rows, right and left step to the button.
 */
@Component({
  selector: 'app-search-field',
  imports: [
    RouterLink,
    Icon,
    HighlightedLine,
    MatchSegmentsPipe,
    ImagePlaceholder,
    Button,
    WarningNote,
    CategoryChip,
    IconButton,
    Frame,
  ],
  host: { class: 'block' },
  template: `
    <!-- action and method are what make the no-JS path real rather than
         nominal: a form without them submits to the *current* URL, so the
         search box on the home page would navigate to /?q=… and drop the
         visitor back where they started. With JavaScript the submit handler
         preempts this and the router does the navigating instead. -->
    <form
      role="search"
      action="/search"
      method="get"
      [attr.aria-label]="text.searchNavAria"
      (submit)="submit($event)"
    >
      <!-- Field and button are two boxes butted together, not one. The edge
           between them is a single line — the button's left border, the field
           having none on that side — and it belongs to whichever control is
           lit: the field's hover and focus reach across through peer-*, and
           the button's own hover takes it back. Focus outranks hover on the
           field, rather than the two being left to whichever order Tailwind
           emits — with a cursor the pointer is still over the field it just
           put the caret in, so the field would light amber where a phone lit
           it secondary and the same state would have two colours. Either highlight therefore
           closes around its control instead of stopping short of the seam.
           Both stretch to the row's height, which keeps them the same size. -->
      <div class="flex items-stretch">
        <!-- Also the positioning context for the dropdown, which hangs off the
             field rather than off the whole row: it lines up with the text
             being typed, not with the submit button. The border lives on the
             wrapper, not the input, so the leading glyph sits inside it. -->
        <div
          class="peer relative flex min-w-0 flex-1 items-center rounded-l-md
                 border-2 border-r-0 border-primary bg-white/80
                 not-focus-within:hover:border-accent
                 focus-within:border-secondary"
        >
          <!-- Leading glyph: a label for the field rather than a control, so it
               is muted and takes no pointer events. -->
          <ui-icon
            [glyph]="searchIcon"
            class="pointer-events-none absolute left-2.5 size-4
                   text-ink-subtle"
          />
          <input
            #input
            type="search"
            name="q"
            enterkeyhint="search"
            autocomplete="off"
            role="combobox"
            aria-autocomplete="list"
            [attr.aria-expanded]="panelOpen()"
            [attr.aria-controls]="listId"
            [attr.aria-activedescendant]="activeOptionId()"
            [maxLength]="maxLength"
            [attr.aria-label]="text.placeholder"
            [placeholder]="text.placeholder"
            [value]="value()"
            (input)="type($any($event.target).value)"
            (keydown)="keydown($event)"
            (focus)="mobileSearch.setFocused(true)"
            (blur)="blurred()"
            class="min-w-0 flex-1 bg-transparent py-2 pr-1 pl-9 text-sm
                   text-ink
                   placeholder:text-ink-subtle
                   focus:outline-none
                   [&::-webkit-search-cancel-button]:hidden"
          />
          @if (value()) {
            <!-- flex on the button itself, not just on its row: the icon is an
                 inline element otherwise, and would sit on the text baseline
                 rather than on the field's centre line. -->
            <button
              type="button"
              class="mr-1 flex shrink-0 cursor-pointer items-center
                     justify-center rounded-full p-1.5 text-ink-subtle
                     transition-colors
                     hover:text-accent
                     active:text-primary-press"
              (click)="clear()"
            >
              <ui-icon [glyph]="xIcon" class="size-4" />
              <span class="sr-only">{{ text.clearAria }}</span>
            </button>
          }

          <!-- Kept in the DOM and hidden rather than removed: the element
               aria-controls names should not vanish from under the input
               between queries. The message is a sibling of the grid, not a
               row inside it — "nothing found" is not something to pick.

               Every press inside the panel is kept from taking focus, so the
               caret never leaves the field: a blur would close the panel under
               the pointer before the click landed, and adding a product would
               end the query it was found by.

               At least 22rem wide, spilling past the field's end where the
               header leaves it narrow: a picture, a name and a price do not
               fit in the field's own width there, and a row broken into one
               word per line is a row nobody scans. On a phone's search
               overlay it is a sheet instead — see panelClass. -->
          <div
            [class.hidden]="!panelOpen()"
            [class]="panelClass()"
            (mousedown)="$event.preventDefault()"
          >
            @if (noMatches()) {
              <p class="p-3 text-sm text-ink-subtle">
                {{ text.noSuggestions }}
              </p>
            }
            <div
              [id]="listId"
              role="grid"
              [attr.aria-label]="text.suggestionsAria"
              class="flex min-h-0 flex-1 flex-col"
            >
              @if (categories().length) {
                <!-- The categories the query names (FR-SEARCH-07), ahead of
                     the products and held above their scrolling: a shortcut
                     that scrolled away behind ten products would be found by
                     nobody. One row of chips, sideways when they do not fit —
                     three stacked chips would take half the panel. The same
                     chip the catalogue draws everywhere else.

                     Scrolled the way the main page's featured row is: no
                     scrollbar, a chip cut at the edge for a thumb, and arrows
                     for a mouse, which has no sideways gesture to find — in a
                     heading row over the chips, as the featured row has them,
                     rather than laid on the chips' names. They stay out of the
                     accessibility tree: the keyboard walks the chips with the
                     arrow keys, and each one it reaches is scrolled into view. -->
                <div class="shrink-0 border-b border-edge pt-2">
                  <div class="flex h-7 items-center justify-between gap-2 px-3">
                    <span
                      [id]="listId + '-categories'"
                      class="text-xs font-medium text-ink-subtle"
                      >{{ text.categoriesLabel }}</span
                    >
                    @if (stripBack() || stripForward()) {
                      <span class="hidden gap-1 pointer-fine:flex">
                        <button
                          uiIconButton
                          size="sm"
                          type="button"
                          tabindex="-1"
                          aria-hidden="true"
                          [disabled]="!stripBack()"
                          (click)="pageStrip(-1)"
                        >
                          <ui-icon
                            [glyph]="chevronRightIcon"
                            class="rotate-180"
                          />
                        </button>
                        <button
                          uiIconButton
                          size="sm"
                          type="button"
                          tabindex="-1"
                          aria-hidden="true"
                          [disabled]="!stripForward()"
                          (click)="pageStrip(1)"
                        >
                          <ui-icon [glyph]="chevronRightIcon" />
                        </button>
                      </span>
                    }
                  </div>
                  <div
                    #strip
                    role="row"
                    [attr.aria-labelledby]="listId + '-categories'"
                    [class]="stripClass"
                    (scroll)="measureStrip()"
                  >
                    @for (
                      category of categories();
                      track category.slug;
                      let j = $index
                    ) {
                      <div
                        role="gridcell"
                        [id]="cellId(0, j)"
                        [attr.aria-selected]="isActive(0, j)"
                        class="flex rounded-xl"
                        [class.outline-2]="isActive(0, j)"
                        [class.-outline-offset-2]="isActive(0, j)"
                      >
                        <app-category-chip
                          size="small"
                          [category]="category"
                          [context]="category.parent"
                          [query]="query()"
                          [alternateQuery]="alternateQuery()"
                        />
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Scrolls rather than grows: ten rows would cover the page the
                   visitor is on. About four and a half fit, the half saying
                   there is more below — except on the phone's sheet, which
                   has the screen to itself and fills it.

                   The pointer gives the row back as it leaves: a row left
                   grey under "Show all results" looked like a choice that
                   Enter would make. -->
              <div
                role="rowgroup"
                [class]="rowsClass()"
                (mouseleave)="activeIndex.set(-1)"
              >
                @for (item of suggestions(); track item.slug; let i = $index) {
                  <div
                    role="row"
                    class="flex items-center gap-3 py-2 pr-3 pl-2"
                    [class.bg-surface-subtle-hover]="
                      i + offset() === activeIndex()
                    "
                    (mouseenter)="hover(i + offset())"
                  >
                    <div
                      role="gridcell"
                      [id]="cellId(i + offset(), 0)"
                      [attr.aria-selected]="isActive(i + offset(), 0)"
                      class="flex min-w-0 flex-1"
                    >
                      <!-- A real link, so the browser's own ways of opening
                           it — a new tab, the context menu — reach it as they
                           would any other. The panel closes on the navigation
                           a plain click makes. Out of the tab order: the caret
                           stays in the field and the arrow keys walk the rows. -->
                      <a
                        [routerLink]="['/product', item.slug]"
                        tabindex="-1"
                        class="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <!-- Decorative: the name beside it says what it shows. -->
                        <span uiFrame [class]="thumb">
                          @if (
                            item.images[0] && !broken.has(item.images[0].thumb)
                          ) {
                            <img
                              [src]="item.images[0].thumb"
                              alt=""
                              class="size-full bg-white object-contain"
                              (error)="broken.add(item.images[0].thumb)"
                            />
                          } @else {
                            <ui-image-placeholder aria-hidden="true" />
                          }
                        </span>
                        <span class="flex min-w-0 flex-col gap-0.5">
                          <!-- The same marked run the address and company fields
                           draw: one query should look like one query wherever
                           it is typed. Highlighted against the settled query
                           rather than the live one — the names on screen
                           answered that query, and marking them against later
                           keystrokes would flicker a highlight the list has
                           not caught up with. -->
                          <span class="line-clamp-2 text-sm text-ink">
                            <ui-highlighted-line
                              [segments]="
                                item.name
                                  | matchSegments: query() : alternateQuery()
                              "
                            />
                          </span>
                          <!-- The per-piece price, as a listing leads with it
                           (FR-UNIT-08) — and the viewer's own, since the API
                           resolves it for their tier (FR-AUTH-05). -->
                          <span
                            class="text-sm font-semibold whitespace-nowrap
                                   text-ink"
                          >
                            {{ price(item).price }}
                            <span class="text-xs font-normal text-ink-subtle">{{
                              price(item).label
                            }}</span>
                          </span>
                        </span>
                      </a>
                    </div>

                    <div
                      role="gridcell"
                      [id]="cellId(i + offset(), 1)"
                      [attr.aria-selected]="isActive(i + offset(), 1)"
                      class="shrink-0"
                    >
                      @if (inCart(item)) {
                        <!-- A mark, not a button: the line is in the cart, and
                           its quantity is changed there — pressing again here
                           would add to it without saying by how much. Drawn as
                           the listing's "added" field is, in the box the
                           button had, so the row does not move. -->
                        <span
                          role="img"
                          [attr.aria-label]="inCartLabel(item)"
                          [class]="addBox + ' ' + addedMark"
                        >
                          <ui-icon [glyph]="circleCheckIcon" class="size-4" />
                        </span>
                      } @else {
                        <!-- Out of the tab order: the caret stays in the field
                           and the keyboard reaches this with the arrows, so it
                           wears the focus ring while it is the active cell. -->
                        <button
                          type="button"
                          uiButton
                          tabindex="-1"
                          [class]="addBox + ' px-0'"
                          [class.outline-2]="isActive(i + offset(), 1)"
                          [class.outline-offset-2]="isActive(i + offset(), 1)"
                          [attr.aria-label]="addLabel(item)"
                          [disabled]="item.availability === 'out'"
                          (click)="add(item)"
                        >
                          <ui-icon
                            [glyph]="shoppingBasketIcon"
                            class="size-4"
                          />
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>

            @if (full()) {
              <ui-warning-note class="mx-3 my-2" role="status">
                {{ buyText.full }}
              </ui-warning-note>
            }

            @if (suggestions().length) {
              <!-- Where submitting the query goes, for a pointer that is
                   already down here. Enter without a selection does the same
                   from the keyboard, so this stays out of the tab order. -->
              <button
                type="button"
                tabindex="-1"
                class="flex cursor-pointer items-center justify-center gap-1
                       border-t border-edge px-3 py-2.5 text-sm font-medium
                       text-primary transition-colors
                       hover:bg-surface-subtle-hover hover:text-accent-strong
                       active:text-primary-press"
                (click)="showAll()"
              >
                {{ text.showAllResults }}
                <ui-icon [glyph]="chevronRightIcon" class="size-4" />
              </button>
            }
          </div>
        </div>
        <!-- The one control that overrides the app's focus outline: secondary
             on this primary fill is barely a shade apart, and an outline
             outside the box would sit beyond the field's rounded edge. White,
             drawn inside. -->
        <button
          type="submit"
          class="flex shrink-0 cursor-pointer items-center rounded-r-md
                 border-l-2 border-primary bg-primary px-3 text-sm font-medium
                 text-white transition-colors
                 [@media(hover:hover)]:peer-[:hover:not(:focus-within)]:border-accent
                 peer-focus-within:border-secondary
                 hover:border-accent hover:bg-accent
                 active:border-primary-press active:bg-primary-press
                 focus-visible:-outline-offset-2 focus-visible:outline-1
                 focus-visible:outline-white"
        >
          {{ text.submit }}
        </button>
      </div>
    </form>

    <!-- Sighted visitors watch the list appear; this is the same event for
         anyone who cannot. Polite, so it waits for a pause in the typing. -->
    <p aria-live="polite" class="sr-only">{{ announcement() }}</p>
  `,
})
export class SearchField {
  protected readonly chevronRightIcon = chevronRightIcon;
  protected readonly circleCheckIcon = circleCheckIcon;
  protected readonly searchIcon = searchIcon;
  protected readonly shoppingBasketIcon = shoppingBasketIcon;
  protected readonly xIcon = xIcon;
  private readonly router = inject(Router);
  /** Whether the caret is here, for MobileSearch.active, which lights the
   * bottom bar's search tab. */
  protected readonly mobileSearch = inject(MobileSearch);
  private readonly search = inject(CatalogSearchService);
  private readonly cart = inject(ProductCart);
  private readonly units = useProductUnits();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');
  private readonly searchCounter = inject(SearchCounter);

  // Off the URL, not `ActivatedRoute`: the header sits outside the outlet,
  // and the root route reports blank params on first render, an empty field
  // for a frame.
  private readonly url = currentUrl();
  private readonly routeQuery = computed(() => {
    const urlTree = this.router.parseUrl(this.url());
    if (urlTree.root.children['primary']?.segments[0]?.path === 'search') {
      return urlTree.queryParams['q'] ?? '';
    }
    return '';
  });

  protected readonly text = inject(STOREFRONT_CATALOG_TEXT).search;
  protected readonly buyText = inject(SHARED_CATALOG_TEXT).buying;
  protected readonly maxLength = SEARCH_QUERY_MAX_LENGTH;
  protected readonly listId = `search-suggestions-${nextId++}`;

  /** Focus on first render, for the phone's search overlay. */
  readonly autoFocus = input(false);
  /**
   * The phone's search overlay: the panel leaves the field's box and hangs
   * under the overlay's row as a sheet, the screen's full width and down to
   * its foot. Hung off the field there, it was a card narrower than the
   * screen with the close button beside it, and showing four results on a
   * screen with room for eight.
   */
  readonly sheet = input(false);
  protected readonly panelClass = computed(
    () =>
      'z-20 flex flex-col overflow-hidden bg-white ' +
      (this.sheet()
        ? `fixed inset-x-0 top-15 max-h-[calc(100dvh-3.75rem)] border-b
           border-edge shadow-lg`
        : `absolute top-full right-0 left-0 mt-1
           min-w-[min(22rem,100vw_-_2rem)] rounded-md border
           border-edge-strong shadow-lg`),
  );
  protected readonly rowsClass = computed(
    () =>
      'overflow-y-auto overscroll-contain ' +
      (this.sheet() ? 'min-h-0 flex-1' : 'max-h-[min(22.5rem,60dvh)]'),
  );
  /** Seeded from the URL, not bound: a landing shows the page's query, and
   * the field is then the visitor's until a navigation brings a new `q`. */
  protected readonly value = linkedSignal(() => this.routeQuery());

  /**
   * Whether the visitor is composing a query, as opposed to looking at one
   * they already submitted. Only typing opens the list: arriving on
   * `/search?q=…` fills the field from the URL, and a dropdown covering the
   * results someone just asked for would be in their way.
   */
  private readonly typing = signal(false);
  /** Which row the keyboard is on; -1 is "none, Enter submits the query".
   * Row 0 is the category strip where there is one, then the products. */
  protected readonly activeIndex = signal(-1);
  /** Which cell of it: a chip of the strip, or a product row's 0 (the
   * product) and 1 (its add button). */
  private readonly activeCell = signal(0);
  /** Set when the last add was refused because the cart is at its line limit;
   * cleared by the next keystroke. */
  protected readonly full = signal(false);

  protected readonly broken = brokenImages();

  protected readonly thumb = `block h-16 w-16 shrink-0 overflow-hidden
                              rounded-md`;
  /** The add button's box and its replacing mark's, one size, so the row does
   * not move. */
  protected readonly addBox = 'inline-flex h-9 w-9 items-center justify-center';
  /** 18rem a chip, whatever the panel's width: one match does not stretch
   * across a wide panel, and two lines of name beside a mark have the room
   * they need on a narrow one. */
  protected readonly stripClass =
    `grid auto-cols-[18rem] grid-flow-col gap-2 overflow-x-auto
     overscroll-x-contain px-2 pt-1 pb-2 ` +
    'snap-x snap-mandatory scroll-px-2 motion-safe:scroll-smooth ' +
    '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  protected readonly stripBack = signal(false);
  protected readonly stripForward = signal(false);
  protected readonly addedMark =
    'animate-field-in rounded-md bg-secondary text-white select-none';

  /**
   * Suggestions for the settled query. Idle unless the visitor is typing,
   * which is what keeps this off the server during SSR and off the first
   * render. Superseded responses are dropped by `resource` itself, so a slow
   * answer for an early prefix cannot overwrite a later one.
   */
  protected readonly query = debounced(this.value, SUGGEST_DEBOUNCE_MS);
  private readonly layout = inject(AlternateLayout);
  protected readonly alternateQuery = computed(() =>
    this.layout.of(this.query()),
  );
  private readonly suggested = resource({
    params: () => {
      const q = this.query().trim();
      return this.isBrowser && this.typing() && q ? q : undefined;
    },
    loader: ({ params }) => this.search.getSearchSuggestions(params),
  });

  /** The answer on screen. A loading `resource` has no value, which would
   * blink the panel per keystroke, so the last answer stays until replaced;
   * only an idle resource clears it. */
  private readonly answer = linkedSignal<Suggestions | undefined, Suggestions>({
    source: () =>
      this.suggested.status() === 'idle' ? NONE : this.suggested.value(),
    computation: (value, previous) => value ?? previous?.value ?? NONE,
  });
  protected readonly suggestions = computed(() => this.answer().items);
  protected readonly categories = computed(() => this.answer().categories);
  /** The products' first row: after the category strip, where there is one. */
  protected readonly offset = computed(() =>
    this.categories().length ? 1 : 0,
  );
  private readonly rowCount = computed(
    () => this.offset() + this.suggestions().length,
  );

  /**
   * Whether the query on screen has been answered. Distinguishes "no matches"
   * from "not back yet", which is what stops a first query from flashing
   * "nothing found" on its way to a full list.
   */
  private readonly answered = computed(
    () => this.suggested.status() !== 'idle' && !this.suggested.isLoading(),
  );
  /** Whether anything came back this session; from then the panel stays up
   * until it ends, not closing between answers. */
  private readonly opened = signal(false);
  /**
   * The last query answered and what it found, counted once the visitor is
   * done with the field (FR-ADM-24), never per answer: those follow each
   * pause in typing, and would count every prefix of a word on its way.
   * Outlives Escape, after which Enter may still submit it.
   */
  private pending: { query: string; results: number } | null = null;
  /** An empty list once the panel is up; a pending first query is neither
   * open nor "nothing found". */
  protected readonly noMatches = computed(
    () => this.panelOpen() && this.rowCount() === 0,
  );

  /**
   * The panel is up from the first answer to the end of the typing session.
   * Anything narrower flickers: "nothing found" giving way to a pending request
   * would close the box for a beat and reopen it with the results.
   */
  protected readonly panelOpen = computed(() => this.typing() && this.opened());
  protected readonly activeOptionId = computed(() =>
    this.panelOpen() && this.activeIndex() >= 0
      ? this.cellId(this.activeIndex(), this.activeCell())
      : null,
  );
  protected readonly announcement = computed(() => {
    if (!this.panelOpen()) return '';
    return this.noMatches()
      ? this.text.noSuggestions
      : fillText(this.text.suggestionCountAria, {
          count: this.suggestions().length + this.categories().length,
        });
  });

  constructor() {
    afterNextRender(() => {
      if (this.autoFocus()) this.input()?.nativeElement.focus();
    });
    // Opens on the first answer, closes only when nothing is asked: an emptied
    // field or an ended session.
    effect(() => {
      if (this.suggested.status() === 'idle') this.opened.set(false);
      else if (this.answered()) {
        this.opened.set(true);
        // An answer is never for a superseded query, so it is the one asked.
        this.pending = untracked(() => ({
          query: this.query().trim(),
          results: this.suggestions().length + this.categories().length,
        }));
      }
    });
    // Whether the strip has anywhere to go changes with its chips and with
    // the panel's width, not only with scrolling.
    afterRenderEffect(() => {
      this.categories();
      this.panelOpen();
      this.measureStrip();
    });
    // Any navigation ends the query: the page a chip opens is the answer. A
    // skipped one too, or a chip for the open category reads as a press that
    // did nothing.
    this.router.events
      .pipe(
        filter(
          (event) =>
            event instanceof NavigationEnd ||
            event instanceof NavigationSkipped,
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.report();
        this.close();
      });
    // The phone's overlay can go with the field still holding a query.
    inject(DestroyRef).onDestroy(() => this.report());
    // The list scrolls, so a row may be out of sight; `nearest` leaves a
    // visible one alone.
    effect(() => {
      const id = this.activeOptionId();
      if (!id) return;
      // The cell rather than its row: the strip scrolls sideways.
      this.host.nativeElement
        .querySelector(`#${id}`)
        ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  }

  protected measureStrip(): void {
    const strip = this.strip()?.nativeElement;
    // A pixel's slack: a scroll position can land a fraction short of the end.
    this.stripBack.set(!!strip && strip.scrollLeft > 1);
    this.stripForward.set(
      !!strip && strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
    );
  }

  /** A panel's width at a time; the snap lands it on a chip's edge. */
  protected pageStrip(direction: 1 | -1): void {
    const strip = this.strip()?.nativeElement;
    strip?.scrollBy({ left: direction * strip.clientWidth });
  }

  protected cellId(row: number, cell: number): string {
    return `${this.listId}-${row}-${cell}`;
  }

  protected isActive(row: number, cell: number): boolean {
    return this.activeIndex() === row && this.activeCell() === cell;
  }

  protected price(item: ProductListItem) {
    // A piece always has a price, so this is never null.
    return (
      this.units.priceRow(item.prices, 'piece') ?? { price: '', label: '' }
    );
  }

  protected inCart(item: ProductListItem): boolean {
    return this.cart.lineFor(item.slug) !== undefined;
  }

  protected addLabel(item: ProductListItem): string {
    return fillText(this.text.addSuggestionAria, { name: item.name });
  }

  protected inCartLabel(item: ProductListItem): string {
    return fillText(this.text.suggestionInCartAria, { name: item.name });
  }

  /** The pointer takes the row, and the product cell with it: the button's
   * own hover says when it is the one under the pointer. */
  protected hover(row: number): void {
    this.activeIndex.set(row);
    this.activeCell.set(0);
  }

  /** Adds the product's smallest order, as untouched buying controls would.
   * The panel stays open; unit and quantity are settled on the cart page. */
  protected add(item: ProductListItem): void {
    if (item.availability === 'out' || this.inCart(item)) return;
    const result: CartAddResult = this.cart.add({
      slug: item.slug,
      name: item.name,
      unit: 'piece',
      pieces: pieceFloor(item.packaging),
      note: null,
      prices: item.prices,
      packaging: item.packaging,
      image: item.images[0]
        ? { full: item.images[0].full, thumb: item.images[0].thumb }
        : null,
      availability: item.availability,
      lineNoteEnabled: item.lineNoteEnabled,
      lineNotePrompt: item.lineNotePrompt,
      pairedCount: item.pairedCount,
      parts: [...item.parts],
      variants: [...item.variants],
      images: [...item.images],
    });
    this.full.set(result === 'full');
  }

  /** Each keystroke reopens the list and drops the selection, which answered
   * the previous query. */
  protected type(value: string): void {
    // An emptied field takes back what it asked.
    if (!value.trim()) this.pending = null;
    this.value.set(value);
    this.typing.set(true);
    this.activeIndex.set(-1);
    this.activeCell.set(0);
    this.full.set(false);
  }

  protected keydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        this.move(1, event);
        break;
      case 'ArrowUp':
        this.move(-1, event);
        break;
      case 'ArrowRight':
      case 'ArrowLeft':
        // Only while a row is selected: otherwise these move the caret, which
        // is what they are for in a text field.
        if (this.panelOpen() && this.activeIndex() >= 0) {
          event.preventDefault();
          const step = event.key === 'ArrowRight' ? 1 : -1;
          this.activeCell.set(
            Math.min(
              Math.max(this.activeCell() + step, 0),
              this.lastCell(this.activeIndex()),
            ),
          );
        }
        break;
      case 'Enter':
        // Intercepted only when a row is selected; otherwise the form submits
        // the typed query, which is what keeps the full result list reachable
        // from the keyboard alone.
        {
          // Read through the list rather than trusting the index: rows on
          // screen can be replaced by a later answer, and Enter must never
          // reach for a row that is no longer there.
          const row = this.activeIndex();
          const category =
            row === 0 && this.offset() === 1
              ? this.categories()[this.activeCell()]
              : undefined;
          if (category) {
            event.preventDefault();
            this.close();
            void this.router.navigate(['/catalog', category.slug]);
            break;
          }
          const selected = this.suggestions()[row - this.offset()];
          if (selected) {
            event.preventDefault();
            if (this.activeCell() === 1) this.add(selected);
            else this.go(selected.slug);
          }
        }
        break;
      case 'Escape':
        // Dismisses the list without touching the query. Swallowed only while
        // the list is open, so a second press still reaches the browser's own
        // "clear the search input" behaviour.
        if (this.panelOpen()) {
          event.preventDefault();
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
    }
  }

  /** Moves the selection, wrapping through "nothing selected", so the typed
   * query is one key away. */
  private move(delta: number, event: KeyboardEvent): void {
    if (!this.panelOpen() || !this.rowCount()) return;
    event.preventDefault();

    const count = this.rowCount();
    const next = this.activeIndex() + delta;
    const row = next < -1 ? count - 1 : next >= count ? -1 : next;
    this.activeIndex.set(row);
    // The column carries from row to row, as in a grid, but not back into the
    // field.
    this.activeCell.set(
      row < 0 ? 0 : Math.min(this.activeCell(), this.lastCell(row)),
    );
  }

  /** The last cell of a row: the strip's last chip, or a product's button. */
  private lastCell(row: number): number {
    return row === 0 && this.offset() === 1 ? this.categories().length - 1 : 1;
  }

  protected go(slug: string): void {
    this.report();
    this.close();
    void this.router.navigate(['/product', slug]);
  }

  /** The caret leaving takes the suggestions with it and unlights the bottom
   * bar's search tab, which is the field's. */
  protected blurred(): void {
    this.report();
    this.close();
    this.mobileSearch.setFocused(false);
  }

  /** Counts the pending query as a search that ended on the suggestions,
   * unless the field has moved on from it before the next answer came. */
  private report(): void {
    const pending = this.pending;
    this.pending = null;
    if (pending && pending.query === this.value().trim())
      this.searchCounter.searched(
        pending.query,
        pending.results,
        'suggestions',
      );
  }

  protected close(): void {
    this.typing.set(false);
    this.opened.set(false);
    this.activeIndex.set(-1);
    this.activeCell.set(0);
    this.full.set(false);
  }

  protected submit(event: Event): void {
    // A real form, so the browser would navigate too; preventing that hands
    // the navigation to the router, not a full page load.
    event.preventDefault();
    this.showAll();
  }

  protected showAll(): void {
    const q = this.value().trim();
    if (!q) return;
    // The results page counts it.
    this.pending = null;
    this.close();
    void this.router.navigate(['/search'], { queryParams: { q } });
  }

  /** Puts the caret in the field, synchronously from the search tab's tap: a
   * phone opens its keyboard only for a focus inside the gesture.
   * `preventScroll`, as the caller scrolls smoothly itself. */
  focus(): void {
    this.input()?.nativeElement.focus({ preventScroll: true });
  }

  /** Empties the field and hands focus back, so the next query can be typed
   * without reaching for the input again. */
  protected clear(): void {
    this.pending = null;
    this.value.set('');
    this.close();
    this.input()?.nativeElement.focus();
  }
}
