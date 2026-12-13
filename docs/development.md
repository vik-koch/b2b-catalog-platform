# Development

How to run the platform on your own machine, check a change, and keep the generated files
current. Deploying a shop is in [deploying-a-shop.md](deploying-a-shop.md); how the code is laid
out is in [architecture.md](architecture.md).

You need Node 24 and Docker with Compose.

## Running it locally

```sh
npm ci
cp .env.example .env
docker compose -f compose.db.yml up -d   # Postgres on 5432, Mailpit on 8025, media on 8027
npx nx run seeder:seed                   # empties the database, migrates, loads the seed bundle, creates the admin
npx nx serve api                         # http://localhost:3000/api
npx nx serve web                         # http://localhost:4200
```

- **Signing in.** The admin is `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. The seeded
  customers and managers share the password in the bundle's `accounts.json`.
- **Mail** lands in Mailpit at http://localhost:8025; nothing leaves your machine.
- **Another shop.** `.env` points `CONFIG_PATH` and `SEED_PATH` at the test fixture. Point
  both at another directory under [deployments/](../deployments/README.md), for example
  `deployments/coffee-kontor-de/config` and `…/seed`, and seed again.
- **A fresh start.** `npx nx run api:serve-fresh` reseeds and then serves the API. Seeding
  always resets the database it is pointed at.

## Checking a change

```sh
npx nx run-many -t lint typecheck test build
npx nx format:write                      # or format:check, as CI runs it
npx nx e2e api-e2e                       # the API against its own stack: API 3100, Postgres 5435, Mailpit 8028
npx nx e2e web-e2e                       # the browser suite: builds the images, runs the stack on http://localhost:8080
```

Both end-to-end suites bring up and empty their own Compose stacks, so they never touch the
database you develop against, and they can run at the same time. The web suite runs in three
engines: Chromium on a desktop and a phone viewport, Firefox on a desktop, and WebKit on an
iPhone for the storefront alone, as staff work on desktops. CI gives each engine a job of its
own. The browsers are installed once, with their system packages:
`npx playwright install --with-deps chromium firefox webkit`. One engine is enough while
working on a change: `npx nx e2e web-e2e -- --project=firefox`.

`npx nx test web -c coverage` adds a coverage report under `coverage/web/` (open
`index.html`). It is a map of thin spots, not a gate: CI does not run it.

`npx nx run web-e2e:audit` opens every page listed in `apps/web-e2e/src/audit/routes.ts`, signed
out, as a customer, as an admin and in edit mode, in every engine the web suite runs in (WebKit
leaves out the staff pages). It compares a screenshot of each with `tmp/baselines/visual/`, and
in Chromium its axe findings against WCAG 2.2 AA with `tmp/baselines/a11y/`: axe reads the DOM,
which is the same in every engine. Take the baseline before a change that moves markup (`--update-snapshots`),
then run it again after: a refactor should change no picture, and a finding fixed or added shows
as a difference. CI does not run it either.

CI runs a few more checks, each a plain Node script:

<!-- prettier-ignore -->
| Script | What it checks |
| --- | --- |
| `tools/check-licenses.mjs` | Every production dependency has an allowed licence |
| `tools/check-deployments.mjs` | Every committed deployment boots and seeds; `--config-dir <dir>` checks one config directory |
| `tools/check-aria-text.mjs` | A text meant only for screen readers is never shown on screen |
| `tools/check-bare-buttons.mjs` | Every button in the web app is drawn by a UI primitive, or is listed in the script with its reason |
| `tools/check-comments.mjs` | No comment uses an em dash as punctuation, and every path a comment names exists |
| `tools/check-doc-links.mjs` | Every relative link in the Markdown leads to a file, folder or heading that exists |
| `tools/check-initial-bundle.mjs` | The browser's first download stays within its budget and carries no Zod (after `nx build web --statsJson`); `--report` shows what the first load and each lazy page weigh, `--save`/`--baseline <file>` keep and compare a report |
| `tools/migrate-config.mjs --check` | The last release's config, migrated with this release's map, still loads |

## Generated files

Several files are generated from the code they describe, and CI fails when one is stale. Run
the generator in the same change:

<!-- prettier-ignore -->
| File | Regenerate after | Command |
| --- | --- | --- |
| `contract-routes.generated.ts` in each web folder that calls an entry point (`platform/`, `core/<area>/`, `<audience>/<area>/`) | changing a route's method, path or input/output structure | `node tools/generate-contract-routes.mjs` |
| The contents of `docs/requirements.md` | adding or retitling a requirement | `node tools/generate-requirements-index.mjs` |
| The index in `docs/adr/README.md` | adding an ADR or changing its status | `node tools/generate-adr-index.mjs` |
| The area graph in `docs/architecture.md` | adding, moving or removing an import between areas, or changing the table in `tools/lint/area-boundaries.mjs` | `node tools/generate-area-graph.mjs` |
| `docs/mail.md`, `docs/mail/` | changing a mail template or its wording | `node tools/generate-mail-previews.mjs` |
| The tables and journeys in `docs/order-lifecycle.md`, `docs/account-lifecycle.md`, `docs/catalog-sync.md`, `docs/customer-sync.md`, `docs/order-sync.md` | changing a transition, a journey or a mail rule | `node tools/generate-order-lifecycle.mjs` and its siblings |

Each takes `--check` to report instead of write. The screenshots in `docs/images/` are taken by
hand with `node tools/take-screenshots.mjs`; nothing checks them.

## Database changes

Each area keeps its tables in `apps/api/src/core/<area>/<area>-schema.ts`, platform its own in
[platform/db/schema.ts](../apps/api/src/platform/db/schema.ts), and
[app.schema.ts](../apps/api/src/app/app.schema.ts) composes them for drizzle-kit. After changing one,
`npx nx run api:db-generate` writes a migration with drizzle-kit, and seeding or
`npx nx run api:db-migrate` applies it. On a server, the migrate container applies it before the
new apps start, so the running version briefly reads the new schema: add first, and remove what
it replaces a release later. A migration that cannot run unattended makes the release a major
([ADR 0044](adr/0044-versioning-by-what-a-release-changes.md)).

## Conventions

- **Requirements first.** A change in behaviour starts as a requirement in
  [requirements.md](requirements.md); a decision that shapes the code gets an ADR
  ([docs/adr/](adr/README.md)).
- **Trunk-based.** Short-lived `feat/123-…`, `fix/123-…` or `debt/123-…` branches into `main`,
  behind a pull request and green CI. Issue titles carry requirement IDs, such as `[FR-CAT-04] …`.
- **A text or config key changes in every deployment.** The fixture and each directory under
  `deployments/` carry the same keys. A release that adds or moves keys ships a map in
  `tools/config-migration/<version>.json` for the deployments kept elsewhere: a moved key names
  the old keys it comes `from`, a new one its `new` value, one whose meaning widened a `template`
  for the old value. `node tools/migrate-config.mjs --check`
  fails CI when the map misses one.
- **Contracts export schemas only.** Limits and helpers a component needs live in import-free
  modules, so they do not pull Zod into the browser ([libs/shared](../libs/shared/README.md)).
- **Audience, then area.** In the API, the contracts and the web app a file lives in
  `<audience>/<area>/` (`storefront`, `admin`, `machine`), moves to `core/<area>/` only once a
  second audience uses it, and goes to `platform/` when it knows no area. Areas import each
  other only along the table in `tools/lint/area-boundaries.mjs`, and ask one above through an
  interface the root binds (`app/area-ports.module.ts`). A config or text file has a block
  per area, and only a root reads it whole (for the files both apps read, through the shared
  library's `deployment` entry). Who changed a row references platform's `identities`, never
  `users`. Texts split by audience only. Lint fails a wrong-way import
  ([ADR 0069](adr/0069-split-web-texts-and-contracts-by-audience.md),
  [ADR 0073](adr/0073-cut-the-code-by-area-and-audience.md),
  [ADR 0074](adr/0074-anchor-actor-references-on-a-platform-identity.md)).
- **Views in `ui/`, containers at the feature root.** A component that only draws (inputs,
  outputs, texts and config) lives in the `ui/` folder of the nearest folder holding all its
  users (feature, area or `core/<area>`) and imports no service, API client or contract; pages
  and services stay at the root, helpers beside what uses them. Lint
  holds the import half; `import type` keeps a contract's shapes out of a view
  ([ADR 0072](adr/0072-keep-views-apart-from-what-loads-data.md)).
- **Colours are roles.** A template names what a colour does (`ink`, `surface-strong`,
  `danger`), never a Tailwind shade; lint refuses the palette. The names, the contrast floors and
  what each role is for are in [design-language.md](design-language.md).
- **A long class list is laid out by variant.** When it does not fit on one line, the classes
  without a variant come first, then one line per leading variant (`hover:`, `active:`,
  `disabled:`), aligned under the first class. Prettier leaves the inside of a string alone, so
  lint does it (`tools/lint/class-lines.mjs`); `npx nx lint web --fix` writes it.
- **Imports come in three blocks:** packages, then `@b2b-catalog-platform/*`, then relative paths,
  each sorted by path, with one import per module. Prettier writes it
  (`@ianvs/prettier-plugin-sort-imports`), so a file shows at a glance which libraries, areas and
  neighbours it leans on. It never sorts across a side-effect import (`import 'x';`), so one
  that has to run first stays first.
- **Comments say why, briefly.** A comment is there for what the code cannot show: a trap, an
  ordering constraint, an invariant. It does not retell the code or its history; git and the
  ADRs hold that.
- **One class per file.** A component, directive, service or error has its file to itself, named
  after it, together with the types only it uses. A small error class too: who throws it changes,
  and a caller that catches it should not import the service. Only a spec keeps its test hosts
  and fakes inside it. Lint refuses a second class (`max-classes-per-file`).
- **Names in code are US English** (`color`, `customize`), as the platform's own APIs are, so a
  search finds one spelling; comments and docs are British. A spelling already stored or on the
  wire keeps it: the `cancelled` order status is a Postgres enum and a machine API value, and the
  names that mirror it, the seed bundle's fields and the text and config keys stay as they are.
- **Tables in Markdown are written compact** under a `<!-- prettier-ignore -->` line, so adding
  a row changes one line.
- [CLAUDE.md](../CLAUDE.md) is the project brief the AI sessions work from, and the shortest
  summary of the rules above.
