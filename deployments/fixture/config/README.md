# Per-deployment config

This directory is bind-mounted read-only into **both** the `web` and `api`
containers at `/config` (see `compose.yml`). It is the single per-deployment
config surface: branding, text and wording are retuned here without
rebuilding the public image.

This one is the **test fixture** (the Coffee Kontor, in English): the local
smoke test and the test suites run on it. The demo stacks run the other
directories in [deployments/](../../README.md). A real deployment ships its own
copy instead (via `CONFIG_DIR`, see below) and never commits it here.

## The files

```
deployment.json        the deployment's public facts      web + api, sent to every visitor
api.json               what only the API reads            api
texts/shared.json      shared names                       web (every page) + api
texts/storefront.json  the customers' wording             web (every page)
texts/admin.json       the staff's wording                web (fetched by admins)
texts/mail.json        every email                        api
texts/pdf.json         the documents the API draws        api
assets/                logo, favicon, fonts               served by the web
password-blocklist.txt                                    api, optional
```

- `deployment.json` → `DeploymentConfig` (the locale, branding, contact, seller, locations,
  map provider, cookie-consent flag, which consents are asked for, whether orders carry an
  invoice address, phone and company-id input rules, address rules, currency,
  tax basis, collection points, delivery zones, order-reference format, the
  second sign-in step). **Everything in it is visible to any visitor**: the web
  injects the whole file into every page. The API reads it too, for the halves
  an order depends on: it validates a submitted collection point, resolves the
  delivery zone itself rather than trusting the browser's, formats money for
  the mails, and mints the order reference.
- `api.json` → `ApiConfig`, what only the API reads and a visitor has no use
  for: whether the receipt attaches the terms, how long records are kept, how
  long a session lasts, and what an unattended sync run may do. A new setting
  goes here unless the browser needs it.
- `texts/shared.json` → `SharedText`, the shop's **shared names** — what the
  storefront, the admin, mail and the order summary would otherwise each repeat
  (page names, units, the tax statements, the controls every screen has) — and
  what customers read in more than one place, such as a field's check or an
  order's status. Never wording only staff read. **Browser-delivered** via
  shell state and **also loaded by the API**.
- `texts/storefront.json` → `StorefrontText`, the **customers'** wording
  (storefront chrome, the login form, error messages). Staff read it too where
  they are shown what a customer sees: the product preview, an address form,
  the customer's version of an order. **Browser-delivered** via shell state.
- `texts/admin.json` → `AdminText`, the wording of the **admin** surfaces
  (editors, management screens, catalog sync, storefront edit mode).
  **Browser-delivered on demand**: fetched from `/admin-text.json` once an admin
  needs it, rather than injected into every visitor's document (ADR 0009,
  amendment 2). Non-secret, like everything else on this side of the line.
- `texts/mail.json` → `MailText`, every email the app sends, one section per
  message. **Server-only** — rendered in the API, never sent to a browser.
- `texts/pdf.json` → `PdfText`, the documents the API draws as PDFs: the order
  summary, and the file name of the terms attached to a receipt.
  **Server-only**, like the mail text.

The mails and the PDFs take the branding (shop name, header colour), the
typeface and the money formatting from `deployment.json`.

A name that reads the same to customers and staff is in `texts/shared.json`
once; where staff word a thing differently (order statuses, the messages under
a field), theirs is in `texts/admin.json`, and in `texts/mail.json` where a
staff mail needs it. `texts/shared.json` reaches every visitor, so nothing only
staff read goes there. Controls that read the same on every screen — Cancel,
Close, Remove, "Saving…" — are its `actions`; a control that names what it does
("Delete selection") keeps its own key, and staff-only verbs (Save, Edit,
Delete) are the admin text's `actions`. Wording for entries the deployment
itself defines — delivery zones, collection points, company-ID formats — sits
beside those entries in `deployment.json`. ADR 0018 (amendment) has the
reasons.

Both containers find the directory through one variable, `CONFIG_PATH`, which
compose sets to the `/config` mount; for `nx serve` the workspace `.env` points
it at this directory (`CONFIG_PATH=config`). Every file is named relative to
it, so there is nothing else to wire, and a deployment cannot point one file
somewhere the others are not.

A deployment may also mount a **common-password blocklist** — a plain
newline-separated file of passwords to refuse, named by `PASSWORD_BLOCKLIST_FILE`
(api). It is optional and has no default: which passwords are common depends on
the language a deployment's customers think in, so the list belongs to the
deployment rather than to this repo. Published top-N lists are the usual source.
Without one, the length floor and the pattern rules still apply. The committed
demo list is deliberately short; replace it, do not extend it in this repo.

> The browser-delivered vs server-only split is deliberate: what the web reads
> ends up in page source, so never put anything sensitive there, and nothing
> only the API needs either. Keeping the files separate keeps that line visible
> (ADR 0018).

What belongs to one area of the shop sits in a block named after it, such as
`site` for the pages, consent and the contact page; what the whole shop shares
stays at the top of the file.

Each file must be **complete** (no partial overrides), and an unknown key stops
the boot as surely as a missing one. The authoritative shape of each is its Zod
schema, put together from the parts each area of the code owns:
`libs/shared/src/deployment/deployment-config.ts` (read by both apps),
`libs/shared/src/deployment/shared-text.ts`, `apps/api/src/app/app.config-files.ts`
(`api.json`), `apps/web/src/app/app.texts.ts` (storefront and admin texts),
`apps/api/src/app/app.texts.ts` (mail and PDF texts). The
committed demo files are the worked example to copy from.

### What describes your shop

Most of these files are wording any shop of the kind would use. These are the
parts that are about one shop, and a new deployment rewrites all of them:

- `deployment.json`: `branding` (the name, the tagline, the logo's size, the
  colours, the first year of the copyright), `seller`, `contact`, `ordering.pickup`,
  `ordering.delivery`, and `site.locations`, `site.mapProvider` and `site.elsewhere`.
- `texts/storefront.json`: `home` and `footer`, first in the file, and
  `site.map` and `site.consent`.
- `assets/`: the logo, the favicon and the picture of a shared link (below).
- The static pages — about, conditions, terms, privacy, imprint, withdrawal and
  the contact page's text — are written in the admin, not here. The privacy
  policy names the map provider too, so a change of provider changes it as
  well.

`branding.tagline` says what the shop is in a line. It is the landing page's
heading, and with the name the title of every page that has none of its own:
`Coffee Kontor — Wholesale specialty coffee`. `site.mapProvider` is who serves the
map embeds; the map notice and the cookie banner name it as `{provider}`.

### Colours

`branding.theme` sets the shop's colours, each key the colour role of the same
name ([design-language.md](../../../docs/design-language.md) says what each
role is for). Only the brand is required: `primary`, `secondary` and `accent`.
Everything else keeps the app's own default unless set.

- **The brand's press and stronger accent** (`primaryPress`, `accentStrong`)
  are mixed from it, 15% toward black, unless set.
- **The accent** is every control's hover, so it stays clear of the status
  hues (red, amber, green, sky): a hovered link in amber reads as a warning.
  It carries text, so it needs 4.5:1 on `surface` and under white.
- **The greys** are set one role at a time. The three grounds (`surfaceSubtle`,
  the page; `surface`; `surfaceStrong`) carry their hovers, presses, the chip
  and the loading blocks with them, so a cool palette is about ten keys: the
  grounds, `ink`, `inkSubtle`, `inkDisabled`, `edge`, `edgeStrong` and
  `edgeInput` (a field's edge, which needs 3:1 on the page), and `chip` if the
  mix of the grounds is not right for it. Written as `#rrggbb`,
  `ink`, `inkSubtle`, `edge`, `surface` and `surfaceSubtle` colour the mails
  too; a mail client reads no other form, so another keeps the mails on the
  defaults.
- **A status colour** (`danger`, `warning`, `success`, `info`) is set whole,
  every role it has, each as `#rrggbb`. Set one when the brand comes too close
  to red or amber for the two to be told apart. Its text must stay readable,
  so each pair is measured when the app starts; one under the floor stops it
  and names the role.

### The locale

`locale` is the one language the deployment speaks, as a BCP 47 tag in its
canonical form (`"de-DE"`, not `"de_DE"`):

```json
"locale": "de-DE"
```

It is the language every page and mail declares — what a screen reader picks
its voice by — and the conventions every date, number and amount follows,
on the pages, in the mails and in the PDFs. Set it to the language the texts
are written in, with the region whose conventions the shop keeps. The
currency itself is `currency.code`.

`timeZone` is the shop's own day, as an IANA zone name:

```json
"timeZone": "Europe/Berlin"
```

An order reference is dated in it, and so are the dates in mails and PDFs and
the line saying when a legal page last changed. A name the platform does not
know stops the boot. Left out, the shop keeps UTC.

### Keeping two words on one line

Where a phrase must never break across lines — a short label in a table column
the reader can drag narrow, a figure and its unit — write a non-breaking space
as the JSON escape ` `: `"paid in full"`. It is valid JSON, it
parses to a real non-breaking space, and unlike a pasted one it stays visible to
whoever edits the file next. Status badges do not need it: they never wrap.

### Texts nobody sees

A key ending in `Aria` is never on screen: a screen reader reads it out. It is
the name of an icon-only button, a hint only a screen reader hears, or an
announcement such as how many suggestions appeared. It can be a whole phrase
and need not fit anywhere, so word it to be heard. A tooltip is not one of
these — it shows on hover — so its key has no suffix. CI
(`tools/check-aria-text.mjs`) fails if an `…Aria` text is ever put on screen.

### Ways to reach the shop

`contact` in `deployment.json` lists the ways to reach the shop. The footer
and the phone's menu show all of them; the header shows those not kept out of
it. Each entry is an address, the words shown with it and a mark:

```json
"contact": [
  { "href": "tel:+49401234567", "label": "+49 40 1234567", "glyph": "phone" },
  { "href": "mailto:hallo@coffee-kontor.example", "label": "hallo@coffee-kontor.example", "glyph": "mail" },
  { "href": "https://chat.example/coffee-kontor", "label": "Chat", "icon": "chat.svg" }
]
```

- `href` starts a call (`tel:` and the number's digits, a leading `+` allowed),
  a mail (`mailto:`) or opens a page (`https://`, in a new tab). Nothing else is
  accepted.
- `label` is the text shown, written as the shop writes it: spaces in a number
  are fine here, as the `href` carries the digits.
- The mark, drawn in the header and the phone's menu (the footer shows the
  words alone), is either a `glyph` the platform offers — `phone`, `mail`,
  `message-circle`, `send` or `link` — or an `icon`, a file in `assets/` drawn
  as a mask in the text's colour, like the [links elsewhere](#assets-logo-favicon-fonts).
  A non-square icon states its `width` and `height`. Either way the mark is as
  tall as the text, so an added service cannot change the header's height.
- `"header": false` keeps the entry out of the header, for an address too long
  for it or one that matters less: the footer and the phone's menu still show it.

The header keeps its entries on one line and drops the last ones where it
runs out of room, so put the one that matters most first. Leave `contact` out,
or write `[]`, for none anywhere; the footer's contact group then holds only the
button to the contact form.

### The seller in the footer

A jurisdiction that wants the seller identifiable on every page, not only on
the imprint, gets a group in the footer from `seller` in `deployment.json`,
under the seller's name:

```json
"seller": {
  "name": "Coffee Kontor GmbH",
  "registration": ["HRB 000000 Hamburg", "USt-IdNr. DE000000000"]
}
```

Each `registration` entry is written whole, label included, because which
numbers a seller quotes and what they are called is the jurisdiction's; each
gets a line of its own. How to reach the seller is the footer's contact group,
from `contact`, so an email only the footer should show is an entry there with
`"header": false`. Leave `seller` out and there is no group. The imprint page
stays the place for the full seller details.

### What search engines are told

The main page describes the business to search engines (NFR-SEO-07), from
what this file already holds: `branding.name`, `seller.name` as the legal name,
the first `tel:` and `mailto:` of `contact` as its phone and mail, its
`https://` entries as further ways in, `site.elsewhere` as the same shop
elsewhere, and the pickup locations as its places. A place's opening hours are
written once more for them, since they cannot read the `description` a person
does:

```json
"locations": [
  {
    "key": "speicherstadt",
    "name": "Speicherstadt Office",
    "address": "Am Sandtorkai 30, 20457 Hamburg",
    "description": "Weekdays 9:00–17:00, at the counter on the ground floor.",
    "hours": [{ "days": ["Mo", "Tu", "We", "Th", "Fr"], "opens": "09:00", "closes": "17:00" }]
  }
]
```

`days` are `Mo` to `Su`; a week with two kinds of day, or a lunch break, takes
one entry per stretch. Nobody sees `hours` on the page, so change them with the
description. Leave them out and the place is named without hours.

### A notice above every page

`notice` in `deployment.json` puts a line above the header of every page and
above the content of every mail: that the shop is a demonstration, or closed
over the holidays.

```json
"notice": {
  "text": "We are closed from 24 December to 2 January.",
  "link": { "label": "Opening hours", "url": "https://shop.example/pages/contact" }
}
```

The `link` is optional and follows the text. Its `url` is absolute, because a
mail has no page to resolve a path against. The notice cannot be dismissed, and
the order documents never carry it. It is a setting rather than a text key, so
a deployment without one simply leaves `notice` out; changing it is a config
change and a restart.

### Consent to processing personal data

Where a jurisdiction wants consent asked as a statement of its own, the shop
offers two purposes, each switched on its own:

```json
"site": {
  "consent": {
    "contact": false,
    "account": false
  }
}
```

- `contact` is asked on the contact form. Its text is read at `/inquiry/consent`.
- `account` is asked on the registration form. For a customer account opened on
  the holder's behalf, it is asked instead on the page where they first choose a
  password. Its text is read at `/register/consent`.

Both keys are required. Switch a purpose on only where the processing rests on
consent. Leave it off where it rests on the contract or the shop's legitimate
interest, which is the usual case in the EU: the form then shows no box. The
demo leaves both off. A consent text is not a published page, so neither
`consent-contact` nor `consent-account` belongs in `site.pages.published`, and the
config is refused if one is listed there.

The text and the wording beside the box are written in the admin page editor,
not here. The admin panel lists the texts of the purposes switched on, beside
the search for a person's consent records. Every save is a new version. The
wording marks the words that open the text with square brackets, once:
`I [consent] to …`. A consent is recorded against the version the person saw. A
purpose switched on whose text was never written refuses its form rather than
sending it without the consent. So write the text before switching it on.

Whether or not a box is asked, the contact form, registration and checkout
carry a line pointing at the privacy page, worded by `site.privacyNotice` in
`texts/storefront.json`. It shows only where `privacy` is published.

### Terms of sale

Publishing `terms` gives the shop a page of terms that every order accepts.
Checkout says so beside the submit button, worded by `site.termsNotice` in
`texts/storefront.json`. Each order records the version of the terms current when it
was sent. Staff see that version on the order, and the customer's receipt and
the order summary name its date. A deployment that does not publish `terms`
records nothing and says nothing, and neither does one that publishes it before
anybody has written the page: write the terms before switching maintenance
mode off.

```json
"ordering": {
  "terms": {
    "attachToReceipt": true
  }
}
```

The switch is in `api.json`, since only the API acts on it, and
`attachToReceipt` is required. Switch it on where the jurisdiction wants the
terms on a medium the customer keeps, which a link to a page that can change
is not: the receipt then carries the accepted version as a PDF, named by
`ordering.terms.fileName` in `texts/pdf.json`. The demo switches it on, as
an EU shop would. The PDF is set in the same face as the order summary, so a
deployment writing in a non-Latin script needs `branding.font.pdf` for it too.

The order summary prints `ordering.orderSummary.returnNotice` from `texts/pdf.json`
under the total, where it is set: the summary is the paper handed over with the
goods, so it can tell the customer in writing how to return them. Leave the key
out to print nothing.

Publish `withdrawal` only where the jurisdiction prescribes a withdrawal notice
of its own. Elsewhere, the return procedure belongs in the terms.

### Tax basis

Every deployment states the tax basis its prices are quoted on: `included`,
`added` (on the invoice) or `none`. The statement appears under every total
and on the conditions page. It is a statement, not a calculation: the platform
never works out a tax amount, because the shop's invoice states that figure.

```json
"catalog": {
  "tax": {
    "basis": "included",
    "rate": 19,
    "statedAtPrices": true
  }
}
```

A basis that charges tax requires `rate`, the default rate as a percent with at
most two decimals, and `statedAtPrices`. Under `none`, write only the basis.
The basis belongs to the seller, never to a product. Goods taxed at a different
rate carry a rate of their own; they never carry a basis of their own.

Switch `statedAtPrices` on where the jurisdiction expects a consumer price to
say what it includes, as the demo does as an EU shop. The product page then
states the basis under the price, and the listings once under the products.
With it off, only the totals and the conditions page state the basis.
Where the price beside a product should say more, such as that delivery comes
on top, the optional `tax.atPrice` in `texts/shared.json` wraps the statement there
(`{statement}`); the demo's reads "{statement}, plus delivery", and its listing
lines say the same. Totals never carry it, since a pickup order has no
delivery.

A total names the rate its lines share. Once a cart or an order mixes goods
taxed at different rates, the total states only the basis and each line states
its own rate; staff screens state every line's rate regardless. An order keeps
the basis it was submitted under, so changing `basis` later restates nothing
the shop has already quoted.

The statements are `tax` in `texts/shared.json`, one wording for the storefront,
the mails and the order summary, with `tax.listing` under a listing and
`tax.atPrice` beside a price; `ordering.conditions.tax*` in
`texts/storefront.json` words the conditions page. `{rate}` is the rate written as the deployment writes numbers;
the `mixed` forms are the totals that name no rate.

### The featured row

The main page's row has five places. `catalog.featuredPlaces` (in `api.json`)
says how many of them go to the products an admin marked as featured, from 0
to 5; the others go to products drawn from the rest of the catalog. Optional,
and absent means 5: the marked products take every place they can. Set it
lower where a handful of marked products would otherwise make the row the same
every time. Where either kind runs short, the other fills its places. The demo
writes 5.

```json
"catalog": { "featuredPlaces": 3 }
```

### Retention

The platform keeps orders' personal details and two kinds of evidence about
personal data for a period, and removes each once its period has run out. A
sweep checks daily, starting a minute after the API boots.

```json
"retention": {
  "consentRecordDays": 1095,
  "destructionRecordDays": 1095,
  "orderDays": 1095
}
```

`retention` is in `api.json`, and all three keys are required, in days, because each period is a legal decision
for the deployment.

- `consentRecordDays` is how long a consent record is kept, counted from its
  withdrawal. A contact consent counts from when it was given, unless it was
  withdrawn. An account consent nobody withdrew is kept as long as the account.
- `destructionRecordDays` is how long a record that personal data was
  destroyed is kept. Such a record is written whenever an account is deleted, a
  registration is declined, the sweep deletes a consent record, or an order's
  personal details are removed. When the record itself expires, it is deleted
  without leaving another record.
- `orderDays` is how long a finished order keeps its personal details: contact,
  invoicing and delivery details, notes, and the documents supplied for it. An
  order is finished once it is completed, declined or cancelled and no payment
  is awaited, and the period counts from the last thing that happened to it.
  The order itself, its lines and its totals stay. Nobody is mailed; the privacy
  policy states the period.

The demo keeps all three for three years, about the length of a common
limitation period for claims.

### Search counts

The admin's statistics count what visitors search for, as a total per query
and day. `statistics.searchDays` (in `api.json`) is how many days those counts
are kept; the retention sweep deletes older ones. Optional, and absent means 90. A query is what a visitor typed and may hold something they should not
have typed into it, such as a name, which is why it does not stay for good.
The other statistics are kept: they count where visits came from, not what
anyone wrote.

```json
"statistics": { "searchDays": 90 }
```

### A code after the password

A deployment can ask the person to prove they hold the account's mobile number
after the password ([FR-AUTH-12](../../../docs/requirements.md#fr-auth-12)): by a
code sent to it, or by a call from it to a number the site shows. Which of the
two follows from the provider, below. The key,
`accounts.signInStep`, is optional, and absent means off. The demo leaves it out.

```json
"accounts": {
  "signInStep": {
    "mode": "always",
    "roles": ["user", "manager", "admin"],
    "exemptableRoles": ["manager", "admin"],
    "trustDeviceDays": 30
  }
}
```

- `mode` is `off`, `once` or `always`. `once` asks once, to confirm the number,
  and never again: that is phone verification, not a second factor. `always`
  asks at every sign-in.
- `roles` lists who is asked. A role left out signs in with the password alone.
- `exemptableRoles` lists the roles an admin may exempt one account of, on the
  account's page, for instance a maintainer with no number in the deployment's
  country. Optional, and absent means nobody. The exemption is recorded with
  the admin and the date. Taking a role off the list ends every exemption of
  that role at once.
- `trustDeviceDays` lets the person tick "remember this browser" on the code
  or call screen, at `always` only. That browser then skips the step, never
  the password, for this many days. Signing out and changing the password leave
  it remembered; a changed number, or a disabled or deleted account, forgets
  every remembered browser. Optional, and absent or 0 means never, which is
  what a rule asking for the step at every sign-in wants.

Where an account takes the step, its number is how it signs in, and only staff
change it: the holder sees it on their account page but cannot edit it, and a
sign-in never asks for one. An account with no number the step can use cannot
sign in until staff enter one.

The provider is a sidecar of the deployment's own, set in the environment (see
`.env.example`), and a deployment sets one of the two:

- `SIGN_IN_CODE_URL`: codes, sent by the code sidecar. The text a code travels
  in is `accounts.signInCode.message` in `texts/mail.json`; keep it to one SMS, since a
  second part costs a second message.
- `SIGN_IN_CALL_URL`: calls, checked by the call sidecar. The site shows the
  number to call and goes on by itself once the call has come.

Without either, mail stands in: codes go to the account's email address, or,
with `SIGN_IN_MAIL_KIND=call`, a link that does what the call would. That is
fine for trying the feature out but is no second factor.

### How long a session lasts

A session renews while it is used and ends after `session.idleDays` (in
`api.json`) without use. Optional, and absent means 7. A deployment that asks for the step at every
sign-in usually sets it longer, so a customer who keeps coming back is rarely
asked: each new session is a message or a call to pay for. The demo leaves it out.

```json
"session": { "idleDays": 30 }
```

Changing the password, or a staff member disabling the account, still ends
every session at once.

## Assets (logo, favicon, fonts)

Per-deployment **assets** live in an `assets/` **subdirectory** of this mount:

```
config/
  deployment.json
  api.json
  texts/
  password-blocklist.txt
  assets/
    logo.svg
    favicon.svg
    favicon.png
    share.png          # optional: the picture of a shared link
    marktplatz.svg     # optional: one per "elsewhere" or "contact" icon
    fonts/             # optional: @font-face css + woff2 files
```

The web SSR server serves `assets/` ahead of the baked static files: a request
for `/logo.svg` or `/favicon.svg` is answered from `config/assets/`.

> Only `assets/` is web-served — never the mount root. The `*.json` (especially
> the **server-only** `api.json` and `texts/mail.json`) sit beside it and are
> never reachable from a browser.

`logo.svg` is drawn as a **CSS mask**, not as an image: it takes the theme's
colours, so it answers a pointer with the accent like every other control in the
header. That means it renders in **one colour** whatever the file contains —
draw it as a single-colour mark, and let the shapes rather than the fills carry
it. Its companion in `deployment.json` is `branding.logo`, its intrinsic
`width` and `height` copied off the file. The header always draws the
logo 40px high, so these are not a display size — they are what lets the browser
keep the logo's space before the file has arrived, instead of letting the search
field beside it take the width and hand it straight back. Replace the logo with
one of another shape and these two go with it.

A link to the shop pasted into a messenger shows a preview with a picture
(NFR-SEO-06). A product brings its first picture and a category its own; every
other page shows the file `branding.shareImage` names:

```json
"shareImage": "share.png"
```

Messengers ignore SVG, so this one is a **PNG or JPEG**, best at **1200×630**.
One file serves every preview: a wide one shows it whole, and a square one, as
a compact chat preview draws, keeps only the centre, so the logo and anything
else that must be seen belong in the middle 630×630. Leave the key out and those
pages are shared without a picture.

The **places the shop also exists** (FR-NAV-07) bring one icon each, beside the
logo and on the same terms — a single-colour mark, painted as a mask so the row
takes the site's own colours rather than reading as a strip of stickers. Each
entry of `site.elsewhere` in `deployment.json` names the file, where it goes
and the words shown beside the mark, which a screen reader announces:

```json
"elsewhere": [
  {
    "label": "Marktplatz",
    "url": "https://marktplatz.example/shops/coffee-kontor",
    "icon": "marktplatz.svg"
  }
]
```

The list is also the order the footer draws them in, in a group of their own;
leave it out for a deployment that is only here. Every mark is boxed to one
height and drawn square; a mark of another shape states its own with
`"width"` and `"height"` (any unit, only the ratio counts — the `viewBox` size
will do), so its room is kept before the file loads. A mark that already spells
the name, a service's logotype, takes `"labelShown": false`: the words are then
only announced, not shown.

A deployment that wants its own typeface adds `branding.font` to
`deployment.json`:

```json
"font": {
  "family": "'Some Sans', system-ui, sans-serif",
  "stylesheet": "fonts/fonts.css"
}
```

`emphasisWeight` (100-900) belongs in the same block: it is the weight a price
is set in, and how heavy that should be is a property of the face. The app ships
700, which is a clear step up from the body text in the system stack and too
much in a family whose medium and semibold are close together — set it there
rather than looking for the places a price is drawn.

A deployment whose paperwork should be set in the same face adds `pdf` beside
those two:

```json
"font": {
  "family": "'Some Sans', system-ui, sans-serif",
  "stylesheet": "fonts/fonts.css",
  "pdf": { "regular": "fonts/some-sans.ttf", "bold": "fonts/some-sans-bold.ttf" }
}
```

These are **`ttf` or `otf` files**, not the `woff2` the browser is served: a PDF
embeds TrueType or CFF, and a `woff2` put through the same machinery is tagged
as TrueType and then refused by some readers while rendering fine in others.
Both weights are needed — the layout sets its headings and its total in the
bold one.

Omit `pdf` and the API prints in a standard face every reader already has,
which covers the Latin alphabets with their accents and umlauts (WinAnsi) and
nothing beyond them. **A deployment whose catalogue or addresses are written in
any other script must name its own face here** — characters the standard one
cannot write are drawn as question marks rather than failing the document.

`family` is applied to everything the app draws. `stylesheet` is a path under
`assets/` holding the `@font-face` rules, linked into every document by the SSR
server; put the `woff2` files beside it and reference them relatively. Serving
them from the deployment's own origin rather than a font CDN is the point — a
CDN link makes every visitor's browser announce itself to a third party before
the page has drawn, which is also a consent question nobody wants to answer.
Omit `font` entirely to keep the system stack.

The document `<title>` is not an asset: it is built from `branding.name` and
`branding.tagline` in `deployment.json`, at runtime, so it needs no rebuild
either.

## Deploying a real deployment's config

`infra/deploy.sh` fills the VM's `/config` from `CONFIG_DIR`, which it requires:
a directory under `deployments/` for the demo stacks, and for a real deployment
its own directory of files (held in the private deployment repo), copied into
`/srv/b2b/<stack>/config` before the stack starts.

## When a release moves config keys or files

Every file is loaded whole, so a release that renames, merges or adds a key, or
moves a file, stops a deployment with the old files from booting. Such a
release ships a map in `tools/config-migration/<version>.json`, and the tool
applies it to a deployment's own config directory, keeping its wording and
settings:

```
node tools/migrate-config.mjs --release 1.14.1 --config-dir <dir>           # report only
node tools/migrate-config.mjs --release 1.14.1 --config-dir <dir> --write
```

Run it where the deployment's config is kept — for a real deployment, in the
change that moves it to the new release; for the ones in
[deployments/](../../README.md), in the change that moves the keys in
this one — never on the server at boot.

It needs Node and nothing else: no checkout and no `npm ci`. The script and
the release's map, downloaded from the release tag with the map in a
`config-migration/` folder beside the script (or passed with `--map <file>`),
are enough. With `--write` it writes the release's files and removes the ones
they replace. It reports what it cannot decide: wording new in the release
(written in English), settings new in the release (set to the demo's value),
settings it rewrote into a new form from the deployment's old value, keys merged from several old ones whose values differed in the deployment,
counting texts still written in two forms, and keys the release requires that
the deployment's files never had. A deployment several
releases behind runs each release's map in order.
