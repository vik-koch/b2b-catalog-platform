# Design language

The rules the web app's colours, breakpoints, type and icons follow. [ui.css](../libs/ui/src/ui.css) holds
the values; this page holds the reasoning, so a new screen can pick a colour by what it does
rather than by how it looks. Lint keeps the names honest and the audit keeps the contrast honest
([Keeping to it](#keeping-to-it)).

## Naming

A colour's name is **family · role · intensity · state**, each part optional, always in that
order: `danger-surface`, `surface-hover`, `ink-subtle`, `primary-press`.

- **Family.** Brand (`primary`, `secondary`, `accent`), neutral (no prefix) and status
  (`danger`, `warning`, `success`, `info`).
- **Role**, what the colour paints:
  - a ground: `surface`, `chip`, `skeleton`;
  - text: `ink`;
  - a line: `edge`;
  - a marker: `dot`.

  A status colour's bare name is its text on the page and its fill; `-ink` is its text on its own
  `-surface`.

- **Intensity**: `-subtle` is a step closer to the page than the base, `-strong` a step further
  from it. `surface-subtle` is the page itself, `ink-subtle` the quieter text, `edge-subtle` the
  lighter line.
- **State**: `-hover` and `-press`, named for what they happen on, one and two steps from its
  resting colour; `-disabled` for a control that cannot be used. The brand's hover is its own
  colour, `accent`. A disabled control never takes its hover or press: `ui.css` redefines
  Tailwind's `hover:` and `active:` to skip `:disabled`, so no class has to cancel them.

A name says what a colour does, never which shade it is. Two roles may share a value (a hovered
row and a recessed panel are both stone-100) and still keep two names, because they do different
jobs and a deployment may want to tell them apart. Two roles that do the same job are one role.

Tailwind's palette (`stone-200`, `red-700`) is where the values come from, not a name a template
may use: `ui.css` switches it off and keeps the steps the roles use as private `--palette-*`
values. `white` and `black` stay: white is the text on every fill and the ground of cards and
fields, black only ever translucent (a shadow, the dimming behind an overlay). A role at reduced
opacity is a tint of it and keeps its name: the scrim behind a dialog (`ink/50`), the brand wash
under the site notice, a pressed outlined button or menu row and a bottom-bar tab (`primary/10`,
`/20` pressed), a search match (`accent/25`), the set badge and a variant that is out for now
(`ink/5`). Text is faded only while it is being replaced (figures reloading, a branch being
dragged): opacity takes it under its floor. A record that is over (an
ended order, a closed account, a deleted product) says so with its badge alone, and an
unavailable unit is struck through as well as quieter.

## Contrast

The floors are WCAG 2.2 AA.

<!-- prettier-ignore -->
| What | Floor | Against |
|---|---|---|
| Text, except `ink-disabled` | 4.5:1 | every ground it is drawn on |
| A glyph that identifies a control (an icon button, a chevron), the edge of a field or tick box, a dot that stands alone, a focus indicator | 3:1 | the ground beside it |
| `ink-disabled`, lines, separators, a dot beside its own words | none | |

A state keeps its floor: text that turns `accent` on hover still reaches 4.5:1 on the ground it
hovers over. Colour is never the only sign of a state; a refusal also says so in words. Hover
answers only a pointer that can hover: a touch screen keeps `:hover` after a tap, so `hover:` is
gated in `ui.css`, and lint refuses a `:hover` written into a selector without the same gate.

How the defaults meet the floors:

<!-- prettier-ignore -->
| Pair | Ratio |
|---|---|
| `ink` / `ink-subtle` on `surface`, the darkest ground they meet | 16.0 / 4.95 |
| `primary` / `accent` on `surface` | 6.8 / 5.2 |
| `accent-strong` on `chip` / on the stone-200 hover grounds | 6.9 / 6.2 |
| `accent-strong` on `surface-subtle-hover` | 7.2 |
| `danger` / `warning` / `success` on `surface` | 5.9 / 4.6 / 4.5 |
| A status `-ink` on its `-surface` (danger, warning, success, info) | 6.9 / 6.4 / 6.5 / 6.5 |
| White on `primary` / `primary-press` / `accent` | 7.4 / 10.0 / 5.6 |
| White on `danger` / `danger-hover` / `danger-press` | 6.4 / 8.4 / 10.0 |
| White on `secondary`, the chosen state | 4.7 |
| A `-dot` on `surface-subtle` (danger, warning, success, info) | 4.6 / 3.1 / 3.1 / 3.9 |
| `edge-input` on white / on `surface-subtle` | 3.5 / 3.3 |
| `ink-disabled` on white | 2.6 |

Known exceptions:

- **The cart's count** is white on `warning-dot`, 3.2:1. The count is the same dot as the
  account's waiting-work marker, and white figures were chosen over dark ones that read as a
  foreign colour in the header.

## The roles

The defaults below are the coffee theme's; [Themes](#themes) says what a deployment changes.

### Brand

<!-- prettier-ignore -->
| Role | Default | Used for |
|---|---|---|
| `primary` | `#6f4e37` | The resting brand colour: primary buttons, links, the selected option |
| `primary-press` | primary, 15% toward black | A pressed button, segment or icon control. A colour of its own, because a press that only undid the hover would show nothing to a finger, which never hovers. Links and linked text answer only to hover: a link stays pressed while it is dragged, so a press colour would follow it |
| `secondary` | `#8b6f52` | A state a control has taken: the field that says a product is in the cart, the chosen variant, an open frame |
| `accent` | `#8d5e00` | Hover, on every control; highlights and eyebrows |
| `accent-strong` | accent, 15% toward black | Accent on a ground too dark for it: a hovered chip, a control or row hovered onto `surface-subtle-hover`, a segment hovered inside its track, a notice badge |

### Text

<!-- prettier-ignore -->
| Role | Default | Used for |
|---|---|---|
| `ink` | stone-900 | Body text |
| `ink-subtle` | stone-500 → 600, a quarter step | Everything quieter than body text: secondary copy, meta text (table headers, counts, timestamps), and every glyph that steps back (icons at rest, chevrons, unavailable options) |
| `ink-disabled` | stone-400 | A control that cannot be used. A disabled primary button keeps `ink-subtle` on its `surface-strong` fill instead: it is the page's one action, and switched off it still has to say what it would do |

`ink-subtle` sits a quarter step from stone-500 toward stone-600: stone-500 itself falls below 4.5:1
on the recessed grounds.

### Lines

<!-- prettier-ignore -->
| Role | Default | Used for |
|---|---|---|
| `edge-subtle` | stone-100 | Rows that repeat: grid and list dividers |
| `edge` | stone-200 | Structure: card edges, dividers, table rules |
| `edge-strong` | stone-300 | The edge of a control its words identify: secondary buttons, panels; breadcrumb separators |
| `edge-input` | stone-450, halfway from 400 to 500 | The edge of a field or tick box, the one thing that shows it is there to type into or tick; a segmented pill too, which sits among fields |

### Grounds and their states

<!-- prettier-ignore -->
| Role | Default | Used for |
|---|---|---|
| `surface-subtle` | stone-50 | The page, and the level of the white things on it |
| `surface-subtle-hover` / `surface-subtle-press` | stone-100 / 200 | A control on the page or on white, hovered and pressed |
| `surface` | stone-100 | A recessed ground: footer, notes, pills, a segmented track, a disabled field, a nested row. One step from the page, as a status colour's `-surface` is |
| `surface-hover` / `surface-press` | stone-200 / 300 | A control on a recessed ground |
| `surface-strong` | stone-200 | One step further: a switch that is off, a disabled primary button |
| `chip` / `chip-hover` | stone-100 → 200, a quarter step / stone-200 | A small fill that has to show on the page: the category chip, the neutral badge. Between stone-100, which all but vanishes on the page, and stone-200, which turns a grid of them grey |
| `skeleton` | stone-200 | A block standing in for content still loading |

White belongs to the page level: cards, fields and the menus over the page are white, and a
control on them takes `surface-subtle-hover` and `surface-subtle-press` like one on the page.

### Status

<!-- prettier-ignore -->
| Family | Says | Roles it has |
|---|---|---|
| `danger` (red) | A refusal: an error, a refused field, a destructive control | bare, `-hover`, `-press`, `-ink`, `-surface`, `-edge`, `-edge-strong`, `-dot` |
| `warning` (amber) | Something to weigh before going on, or work that waits for someone | bare, `-ink`, `-surface`, `-edge`, `-dot` |
| `success` (green) | A thing done | bare, `-ink`, `-surface`, `-dot` |
| `info` (sky) | A state worth pointing out | `-ink`, `-surface`, `-edge`, `-dot` |

Each colour has only the roles the app draws. Their steps are the same across the four: the bare
name is 700, `-ink` 800, `-surface` 100, `-edge` 200, `-edge-strong` 300,
`-dot` 600, and danger's `-hover` and `-press` 800 and 900. Badges and panels share the one
ground, a step from the page as the neutral `surface` is: a badge is `-ink` on `-surface` with
a `-dot` (`uiStatusBadge`), a panel is `-ink` on `-surface` inside an `-edge` (`uiNotice`).
The neutral badge is the one exception, on `chip`, because a grey a step from the page all but
vanishes on it. The neutral panel explains a state rather than stopping the reader: `ink-subtle`
on `surface`, with no edge.

## Focus

One ring on everything focusable: 2px of `primary`, 2px off the control's edge
(`libs/ui/src/ui.css`). The gap shows the ground, so the ring stands apart from a filled button
and never paints over a neighbour. A focused control is raised, so one joined to the next (a
stepper beside its field, the search button) is not covered by it.

- **Fields** show focus on their own edge, which turns `primary`. Tabbed into, they wear the ring
  as well; clicked or tapped into, they do not, as the caret is already where the pointer put it
  (`PointerFocus` marks such a field `data-pointer-focus`). A wrapper that owns a field's border
  says the same with `focus-within:focus-edge field-focus:focus-ring`.
- **Shape.** A control with a shape of its own (a button, a chip, a tile) gives the ring its
  corners. Every link has small corners by default, wherever it is, so its ring matches; a
  button drawn as text takes the same with `focus-box`.
- **Labels.** A label round a checkbox or radio and its words wears the ring, as the whole row is
  what a pointer hits.
- **Inside.** Where there is no room outside (a table cell, stacked rows in a clipped card, a
  disclosure toggle across its panel), `focus-ring-inset` draws the same 2px inside.
- **Boxes.** A disclosure's box wears its lid's ring, open or closed, as the lid folds the whole
  box.
- **Frames.** A photo's frame wears its link's ring, as the photo would cover the link's own, and
  the ring keeps its gap beyond the frame's own ring, 4px off the box.
- **Padding.** A navbar control's ring is drawn close round its glyph and caption, not round the
  padding that makes its target.
- **Wrappers.** A segment round its radio: `has-[:focus-visible]:focus-ring`.
- **Clipping.** A box that clips (a fold, a scroller, a line clamp) keeps padding for the ring,
  given back by a margin, or the clamp moves inside the link, rather than cutting it.
- **Grounds.** On a dark overlay the ring is white, where `primary` would be lost.

## Themes

A deployment's `branding.theme` overrides the roles at runtime: `App` writes them onto `<html>`,
server-rendered pages included, so one image serves every deployment
([ADR 0008](adr/0008-tailwind-owned-primitives-runtime-theming.md)). A key is the role of the
same name, `surfaceStrong` for `surface-strong`; [theme-config.ts](../libs/shared/src/platform/theme-config.ts)
lists them with what each one colours.

- **The brand** (`primary`, `secondary`, `accent`) is the one part a deployment must set. Its
  press and its stronger accent are mixed from it, 15% toward black, unless set too.
- **A grey** is set one role at a time, and a derived role follows the role it derives from: a
  deployment that sets `surface` and `surfaceStrong` gets the hovers, the presses, the chip and the
  skeleton to match without naming them. A cool palette is about ten keys; a different page colour
  is one.
- **A status colour** is set whole or not at all, every role it has in `#rrggbb`: its shades only
  work as a set. At boot each pair is measured against the floors above (its text on the page and
  on its own surface, its dot on the page, a white label on danger's fills), and a pair below its
  floor stops the app with the role named.

## Breakpoints

`md`, `lg` and `xl` are 49.5rem, 65.75rem and 82rem: the window widths at which the product
listing, a grid of 15rem columns with a 1.25rem gap in the page's 82rem frame and 1rem padding,
gains its third, fourth and fifth column (792, 1052 and 1312px). The listing is the busiest page
and reflows there whatever the names say, so every other grid turns at the same widths: grids
that turned 24-32px away from them read as jitter while a window edge was dragged. `sm` keeps
Tailwind's 40rem, the line between phone and desktop rather than a column count.

## Type

Emphasis (a price, the one figure on a listing found without being read) is
`font-weight-emphasis`, not `font-bold`: how heavy "heavy" is belongs to the typeface. 700 is a
step up from the body text in the default font stack, and a shout in a face whose medium and
semibold are barely apart, so a deployment that ships its own font sets
`branding.font.emphasisWeight` once.

## Icons

Glyphs are [Lucide](https://lucide.dev)'s (ISC), owned as data: one constant per glyph in
[icons/glyphs/](../libs/ui/src/icons/glyphs/), drawn by one `Icon` component
([ADR 0008](adr/0008-tailwind-owned-primitives-runtime-theming.md)). Lucide's licence sits beside
them as `LICENSE` and ships on the `/licenses` page
([ADR 0029](adr/0029-third-party-license-attribution-and-policy-gate.md)).

- **One stroke weight**, 1.75 on Lucide's 24-unit grid, the same on both sides of the app. Emphasis
  raises it to 2.25 (the navigation's current tab) through `--icon-stroke-width`; nothing else
  changes it.
- **Size** comes from a class on the icon (`size-4`) or from the control around it through
  `--icon-size`. The colour is `currentColor`: an icon takes the role of the text or control it
  sits in, and a glyph that identifies a control keeps the 3:1 floor above.
- **Decorative.** The SVG is hidden from assistive technology; the control or the words beside
  it carry the name.
- **A new glyph** is copied from the Lucide source into `glyphs/<lucide-name>.ts`, its elements in
  the same order, and imported from that module directly, never through a barrel: chunks are cut
  by module, so a shared one would put every glyph into the first load. A glyph that is not
  Lucide's says so in its comment.

## Keeping to it

- **Only the roles exist.** With Tailwind's palette switched off, `bg-stone-200` draws nothing
  and lint reports it as unknown. Lint also refuses a colour with a palette step, a palette
  variable, a literal colour other than black or white and a Typography colour theme anywhere in
  web code, in templates and in TypeScript strings alike (`no-restricted-classes` in
  [eslint.config.mjs](../apps/web/eslint.config.mjs)).
- **Mail** draws in the same greys: the API's layout takes `ink`, `inkSubtle`, `edge`, `surface`
  and `surfaceSubtle` from the theme where they are hex, the defaults above otherwise.
- **The audit** (`npx nx run web-e2e:audit`) screenshots every page on desktop and phone and
  runs axe against WCAG 2.2 AA, so a contrast slip shows up as a new finding next to its ratio.
- **A new role** gets a name by the grammar above, a default in `ui.css`, a key of the same
  name in [theme-config.ts](../libs/shared/src/platform/theme-config.ts) so a deployment can
  set it, a row here, and a measured ratio if it carries text. A renamed role also moves its key
  in the release's config migration map.
