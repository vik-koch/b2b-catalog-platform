# Roadmap

Iteration plan mapping requirements (see [`requirements.md`](requirements.md)) to delivery order. This doc changes
as priorities shift; the requirements doc stays stable. Live per-iteration tracking: GitHub
Milestones (one per iteration). Release notes: GitHub Releases per semver tag.

<!-- prettier-ignore -->
| # / tag | Milestone | Delivers | Amends |
| :---: | --- | --- | --- |
| 1<br>`v0.1.0` | Static pages, compliance scaffolding, base infra (walking skeleton, CI/CD, IaC, dev+prod) | [FR-NAV-01](requirements.md#fr-nav-01)/[02](requirements.md#fr-nav-02)/[03](requirements.md#fr-nav-03)/[04](requirements.md#fr-nav-04)/[05](requirements.md#fr-nav-05)/[06](requirements.md#fr-nav-06),<br>[NFR-LEGAL-01](requirements.md#nfr-legal-01)/[02](requirements.md#nfr-legal-02)/[03](requirements.md#nfr-legal-03)/[05](requirements.md#nfr-legal-05),<br>[NFR-SEC-01](requirements.md#nfr-sec-01),<br>[NFR-SEO-03](requirements.md#nfr-seo-03),<br>[NFR-OPS-01](requirements.md#nfr-ops-01)/[02](requirements.md#nfr-ops-02)/[03](requirements.md#nfr-ops-03)/[04](requirements.md#nfr-ops-04) | — |
| 2<br>`v1.0.0` | Catalog display + admin login, management & sync; client starts content entry | [FR-CAT-01](requirements.md#fr-cat-01)/[02](requirements.md#fr-cat-02)/[03](requirements.md#fr-cat-03)/[04](requirements.md#fr-cat-04)/[05](requirements.md#fr-cat-05),<br>[FR-ADM-01](requirements.md#fr-adm-01)/[02](requirements.md#fr-adm-02)/[03](requirements.md#fr-adm-03)/[04](requirements.md#fr-adm-04),<br>[FR-AUTH-07](requirements.md#fr-auth-07)/[08](requirements.md#fr-auth-08),<br>[NFR-SEC-02](requirements.md#nfr-sec-02)/[03](requirements.md#nfr-sec-03)/[05](requirements.md#nfr-sec-05),<br>[NFR-SEO-01](requirements.md#nfr-seo-01)/[02](requirements.md#nfr-seo-02),<br>[NFR-LEGAL-06](requirements.md#nfr-legal-06) | — |
| 3<br>`v1.1.0` | Search, listing sort & admin grid filters | [FR-SEARCH-01](requirements.md#fr-search-01)/[02](requirements.md#fr-search-02)/[03](requirements.md#fr-search-03)/[04](requirements.md#fr-search-04)/[05](requirements.md#fr-search-05),<br>[FR-ADM-05](requirements.md#fr-adm-05),<br>[NFR-SEC-07](requirements.md#nfr-sec-07),<br>[NFR-SEO-04](requirements.md#nfr-seo-04),<br>[NFR-OPS-05](requirements.md#nfr-ops-05) | — |
| 4<br>`v1.2.0` | Accounts, roles & tiered pricing | [FR-AUTH-01](requirements.md#fr-auth-01)/[02](requirements.md#fr-auth-02)/[03](requirements.md#fr-auth-03)/[04](requirements.md#fr-auth-04)/[05](requirements.md#fr-auth-05)/[06](requirements.md#fr-auth-06),<br>[FR-NOTIF-01](requirements.md#fr-notif-01)/[02](requirements.md#fr-notif-02)/[04](requirements.md#fr-notif-04),<br>[NFR-SEC-04](requirements.md#nfr-sec-04) | — |
| 5<br>`v1.3.0` | Units of sale, pack pricing & product publication | [FR-UNIT-01](requirements.md#fr-unit-01)/[02](requirements.md#fr-unit-02)/[03](requirements.md#fr-unit-03)/[04](requirements.md#fr-unit-04)/[05](requirements.md#fr-unit-05)/[06](requirements.md#fr-unit-06)/[08](requirements.md#fr-unit-08)/[09](requirements.md#fr-unit-09)/[10](requirements.md#fr-unit-10),<br>[FR-ADM-06](requirements.md#fr-adm-06) | [FR-ADM-01](requirements.md#fr-adm-01)/[05](requirements.md#fr-adm-05),<br>[FR-CAT-04](requirements.md#fr-cat-04)/[05](requirements.md#fr-cat-05) |
| 6<br>`v1.4.0` | Attribute definitions & faceted filtering | [FR-ATTR-01](requirements.md#fr-attr-01)/[02](requirements.md#fr-attr-02)/[03](requirements.md#fr-attr-03)/[04](requirements.md#fr-attr-04)/[05](requirements.md#fr-attr-05)/[06](requirements.md#fr-attr-06)/[07](requirements.md#fr-attr-07)/[08](requirements.md#fr-attr-08)/[09](requirements.md#fr-attr-09)/[10](requirements.md#fr-attr-10),<br>[FR-UNIT-11](requirements.md#fr-unit-11) | [FR-UNIT-06](requirements.md#fr-unit-06)/[09](requirements.md#fr-unit-09),<br>[NFR-SEO-04](requirements.md#nfr-seo-04) |
| 7<br>`v1.5.0` | Cart & order-request checkout | [FR-UNIT-07](requirements.md#fr-unit-07),<br>[FR-CART-01](requirements.md#fr-cart-01)/[02](requirements.md#fr-cart-02)/[03](requirements.md#fr-cart-03)/[04](requirements.md#fr-cart-04)/[07](requirements.md#fr-cart-07)/[08](requirements.md#fr-cart-08)/[09](requirements.md#fr-cart-09)/[10](requirements.md#fr-cart-10)/[11](requirements.md#fr-cart-11) (02 rewritten),<br>[FR-ATTR-11](requirements.md#fr-attr-11),<br>[FR-CAT-06](requirements.md#fr-cat-06),<br>[FR-AUTH-09](requirements.md#fr-auth-09)/[10](requirements.md#fr-auth-10),<br>[FR-ACC-01](requirements.md#fr-acc-01),<br>[FR-NOTIF-05](requirements.md#fr-notif-05)/[06](requirements.md#fr-notif-06),<br>[NFR-SEC-06](requirements.md#nfr-sec-06)/[08](requirements.md#nfr-sec-08) | [FR-UNIT-01](requirements.md#fr-unit-01)/[03](requirements.md#fr-unit-03)/[04](requirements.md#fr-unit-04)/[10](requirements.md#fr-unit-10)/[11](requirements.md#fr-unit-11),<br>[FR-AUTH-01](requirements.md#fr-auth-01) |
| 8<br>`v1.6.0` | Stock availability & work-awaiting indicators | [FR-STOCK-01](requirements.md#fr-stock-01)/[02](requirements.md#fr-stock-02)/[03](requirements.md#fr-stock-03)/[04](requirements.md#fr-stock-04)/[05](requirements.md#fr-stock-05),<br>[FR-WORK-01](requirements.md#fr-work-01)/[02](requirements.md#fr-work-02)/[03](requirements.md#fr-work-03)/[04](requirements.md#fr-work-04) | [FR-ADM-02](requirements.md#fr-adm-02)/[05](requirements.md#fr-adm-05),<br>[FR-SEARCH-04](requirements.md#fr-search-04),<br>[FR-CAT-04](requirements.md#fr-cat-04)/[05](requirements.md#fr-cat-05),<br>[FR-CART-02](requirements.md#fr-cart-02) |
| 9<br>`v1.7.0` | Sold-together sets | [FR-SET-01](requirements.md#fr-set-01)/[02](requirements.md#fr-set-02)/[03](requirements.md#fr-set-03)/[04](requirements.md#fr-set-04)/[05](requirements.md#fr-set-05) | — |
| 10<br>`v1.8.0` | Product documents & certificates | [FR-DOC-01](requirements.md#fr-doc-01)/[02](requirements.md#fr-doc-02)/[03](requirements.md#fr-doc-03)/[04](requirements.md#fr-doc-04) | [FR-CAT-05](requirements.md#fr-cat-05) |
| 11<br>`v1.9.0` | Order processing, payment state & order documents | [FR-ORD-01](requirements.md#fr-ord-01)/[02](requirements.md#fr-ord-02)/[03](requirements.md#fr-ord-03)/[04](requirements.md#fr-ord-04)/[05](requirements.md#fr-ord-05),<br>[FR-CART-05](requirements.md#fr-cart-05),<br>[FR-ACC-02](requirements.md#fr-acc-02),<br>[NFR-LEGAL-04](requirements.md#nfr-legal-04),<br>[NFR-SEC-10](requirements.md#nfr-sec-10) | [FR-CART-06](requirements.md#fr-cart-06),<br>[FR-NOTIF-03](requirements.md#fr-notif-03)/[07](requirements.md#fr-notif-07)/[08](requirements.md#fr-notif-08),<br>[FR-WORK-02](requirements.md#fr-work-02)/[04](requirements.md#fr-work-04),<br>[FR-AUTH-04](requirements.md#fr-auth-04),<br>[NFR-OPS-02](requirements.md#nfr-ops-02) |
| 12<br>`v1.10.0` | Automated catalog sync from the source system | [FR-ADM-07](requirements.md#fr-adm-07)/[09](requirements.md#fr-adm-09)/[10](requirements.md#fr-adm-10),<br>[FR-NOTIF-09](requirements.md#fr-notif-09),<br>[NFR-SEC-09](requirements.md#nfr-sec-09),<br>[NFR-OPS-06](requirements.md#nfr-ops-06)/[07](requirements.md#nfr-ops-07) | [FR-ADM-02](requirements.md#fr-adm-02)/[04](requirements.md#fr-adm-04)/[06](requirements.md#fr-adm-06),<br>[FR-AUTH-05](requirements.md#fr-auth-05),<br>[FR-UNIT-04](requirements.md#fr-unit-04)/[10](requirements.md#fr-unit-10),<br>[FR-WORK-02](requirements.md#fr-work-02),<br>[FR-CAT-01](requirements.md#fr-cat-01) |
| 13<br>`v1.11.0` | Customer exchange with the source system | [FR-ADM-11](requirements.md#fr-adm-11)/[12](requirements.md#fr-adm-12)/[13](requirements.md#fr-adm-13)/[14](requirements.md#fr-adm-14)/[15](requirements.md#fr-adm-15)/[16](requirements.md#fr-adm-16)/[17](requirements.md#fr-adm-17)/[18](requirements.md#fr-adm-18),<br>[FR-AUTH-11](requirements.md#fr-auth-11),<br>[NFR-LEGAL-07](requirements.md#nfr-legal-07)/[08](requirements.md#nfr-legal-08) | [FR-ADM-07](requirements.md#fr-adm-07)/[08](requirements.md#fr-adm-08)/[09](requirements.md#fr-adm-09)/[10](requirements.md#fr-adm-10),<br>[FR-AUTH-01](requirements.md#fr-auth-01) |
| 14<br>`v1.12.0` | Order exchange with the source system | [FR-ADM-08](requirements.md#fr-adm-08) | [FR-ADM-09](requirements.md#fr-adm-09)/[10](requirements.md#fr-adm-10)/[17](requirements.md#fr-adm-17),<br>[FR-ORD-02](requirements.md#fr-ord-02)/[03](requirements.md#fr-ord-03)/[05](requirements.md#fr-ord-05),<br>[FR-NOTIF-09](requirements.md#fr-notif-09),<br>[NFR-LEGAL-07](requirements.md#nfr-legal-07) |
| 15<br>`v1.13.0` | Storefront presentation: links elsewhere, documents held elsewhere, category marks, the main page, richer search, the conditions page, subtree counts, sets, variants; the admin grid's content filter; removing a product in steps | [FR-NAV-07](requirements.md#fr-nav-07),<br>[FR-CAT-07](requirements.md#fr-cat-07)/[09](requirements.md#fr-cat-09)/[10](requirements.md#fr-cat-10)/[11](requirements.md#fr-cat-11)/[12](requirements.md#fr-cat-12)/[13](requirements.md#fr-cat-13),<br>[FR-SEARCH-06](requirements.md#fr-search-06)/[07](requirements.md#fr-search-07)/[08](requirements.md#fr-search-08),<br>[FR-ADM-19](requirements.md#fr-adm-19)/[20](requirements.md#fr-adm-20)/[21](requirements.md#fr-adm-21)/[22](requirements.md#fr-adm-22),<br>[FR-ATTR-12](requirements.md#fr-attr-12)/[13](requirements.md#fr-attr-13),<br>[FR-DOC-05](requirements.md#fr-doc-05) | [FR-NAV-03](requirements.md#fr-nav-03),<br>[FR-CAT-01](requirements.md#fr-cat-01)/[02](requirements.md#fr-cat-02)/[03](requirements.md#fr-cat-03),<br>[FR-SEARCH-02](requirements.md#fr-search-02)/[04](requirements.md#fr-search-04),<br>[FR-ADM-01](requirements.md#fr-adm-01)/[02](requirements.md#fr-adm-02)/[04](requirements.md#fr-adm-04)/[05](requirements.md#fr-adm-05)/[06](requirements.md#fr-adm-06)/[10](requirements.md#fr-adm-10),<br>[FR-ATTR-02](requirements.md#fr-attr-02),<br>[FR-CART-08](requirements.md#fr-cart-08),<br>[FR-DOC-01](requirements.md#fr-doc-01)/[03](requirements.md#fr-doc-03) |
| 16<br>`v1.14.0` | Compliance pass before going live | [NFR-LEGAL-09](requirements.md#nfr-legal-09)/[10](requirements.md#nfr-legal-10)/[11](requirements.md#nfr-legal-11)/[12](requirements.md#nfr-legal-12)/[13](requirements.md#nfr-legal-13)/[14](requirements.md#nfr-legal-14),<br>[FR-ADM-23](requirements.md#fr-adm-23),<br>[FR-AUTH-12](requirements.md#fr-auth-12) | [NFR-LEGAL-01](requirements.md#nfr-legal-01)/[02](requirements.md#nfr-legal-02)/[04](requirements.md#nfr-legal-04)/[08](requirements.md#nfr-legal-08),<br>[FR-NAV-03](requirements.md#fr-nav-03)/[06](requirements.md#fr-nav-06),<br>[FR-ADM-01](requirements.md#fr-adm-01)/[02](requirements.md#fr-adm-02)/[03](requirements.md#fr-adm-03)/[07](requirements.md#fr-adm-07)/[08](requirements.md#fr-adm-08),<br>[FR-CART-02](requirements.md#fr-cart-02),<br>[FR-UNIT-06](requirements.md#fr-unit-06),<br>[FR-AUTH-01](requirements.md#fr-auth-01)/[04](requirements.md#fr-auth-04)/[06](requirements.md#fr-auth-06)/[11](requirements.md#fr-auth-11),<br>[FR-ORD-02](requirements.md#fr-ord-02)/[05](requirements.md#fr-ord-05),<br>[FR-ACC-01](requirements.md#fr-acc-01),<br>[FR-NOTIF-06](requirements.md#fr-notif-06),<br>[NFR-SEC-01](requirements.md#nfr-sec-01),<br>[NFR-OPS-04](requirements.md#nfr-ops-04) |
| 17<br>`v1.14.1`, `v1.15.0`,<br>`v1.15.1`, `v1.16.0`,<br>`v1.16.1` | Maintainability and demo value: text structure, a UI library, two demo shops from one image, a simulated source system, capability docs, the code cut by audience and area | [FR-NAV-08](requirements.md#fr-nav-08),<br>[FR-AUTH-13](requirements.md#fr-auth-13),<br>[NFR-SEO-05](requirements.md#nfr-seo-05) | [FR-ADM-05](requirements.md#fr-adm-05)/[20](requirements.md#fr-adm-20),<br>[FR-AUTH-04](requirements.md#fr-auth-04),<br>[FR-CART-07](requirements.md#fr-cart-07),<br>[FR-DOC-03](requirements.md#fr-doc-03)/[04](requirements.md#fr-doc-04) |
| 18<br>`v1.17.0`, `v1.18.0`,<br>`v1.18.1` | What the live shop asked for next: documents kept for signed-in visitors, the featured row's share, more ways to reach the shop, a company's own document with a registration or an order, previews and structured data for messengers and search engines, the shop's statistics, then what the live shop showed of them, checked in the major browsers and usable without a mouse | [FR-DOC-06](requirements.md#fr-doc-06),<br>[FR-AUTH-14](requirements.md#fr-auth-14),<br>[FR-CART-12](requirements.md#fr-cart-12),<br>[FR-ADM-24](requirements.md#fr-adm-24),<br>[NFR-LEGAL-15](requirements.md#nfr-legal-15),<br>[NFR-SEC-11](requirements.md#nfr-sec-11),<br>[NFR-SEO-06](requirements.md#nfr-seo-06)/[07](requirements.md#nfr-seo-07)/[08](requirements.md#nfr-seo-08)/[09](requirements.md#nfr-seo-09)/[10](requirements.md#nfr-seo-10),<br>[FR-NAV-09](requirements.md#fr-nav-09) | [FR-ADM-03](requirements.md#fr-adm-03),<br>[FR-CAT-09](requirements.md#fr-cat-09),<br>[FR-NAV-05](requirements.md#fr-nav-05)/[07](requirements.md#fr-nav-07),<br>[NFR-LEGAL-02](requirements.md#nfr-legal-02),<br>[NFR-LEGAL-14](requirements.md#nfr-legal-14) |
| later<br>_unscheduled_ | Online card payment — held until the live shop has a merchant account | — | [FR-CART-04](requirements.md#fr-cart-04)/[06](requirements.md#fr-cart-06) |

Notes:

- Iteration 2 ships the minimal admin login ([FR-AUTH-07](requirements.md#fr-auth-07): seeded admin account, config-provided
  credentials) with rate limiting, password hashing, and payload validation ([NFR-SEC-02](requirements.md#nfr-sec-02)/[03](requirements.md#nfr-sec-03)/[05](requirements.md#nfr-sec-05))
  pulled forward — the admin panel cannot be public or unprotected during real content entry.
  Self-service password change ([FR-AUTH-08](requirements.md#fr-auth-08)) comes with it: the seeded password is known to
  whoever can read the deployment config, so the admin must be able — and be made — to replace
  it. Full account management lands in iteration 4.
- Iteration 2 prices come from the default price list only — one price per
  product. Tier→price-list resolution ([FR-AUTH-05](requirements.md#fr-auth-05)) lands in iteration 4.
- Iteration 3 grew past the three search requirements it started with. Search needs sort controls
  to be usable at all ([FR-SEARCH-04](requirements.md#fr-search-04)), and building the matcher makes the admin grid's
  find-a-product problem cheap to solve at the same time ([FR-ADM-05](requirements.md#fr-adm-05)) — the client is entering
  content now and is the one feeling it. The three NFRs are the tail search drags in: a new
  unauthenticated endpoint to rate-limit, listing variants to keep out of the index, and
  zero-result queries to make visible. All additive → `v1.1.0`, no contract breakage.
- Iterations 5–7, and what is now iteration 11, were re-cut from what used to be two rows ("cart & checkout", then
  "payment & delivery"). Planning the cart surfaced a question the requirements had never
  asked — whether the shop sells by the piece. It does not: products sell by piece, pack or
  box, some prices in the source system cover a pack rather than a piece, and some products
  have a minimum order quantity. That is catalog and pricing data, so it earned an iteration
  of its own ([FR-UNIT-\*](requirements.md#fr-unit)) **before** the cart, rather than being discovered inside it. Two
  consequences: the client can start entering packaging data one release earlier, and the
  cart is built once against a settled unit model instead of twice.
- Iteration 5 keeps packaging **out of the bulk sync** ([FR-ADM-02](requirements.md#fr-adm-02) is deliberately not
  amended): the values are admin-entered for now. That is also why [FR-ADM-06](requirements.md#fr-adm-06) lands here — a
  synced product arrives with a price and a category nobody has reviewed and packaging the
  sync does not carry, so it must not be publicly visible until a human has looked at it.
- Iteration 6 was the cart until the client asked for attribute filtering, which took the
  slot and pushed the cart and order processing down one each. The reason is the same one
  that gave the units of sale an iteration of their own: filtering changes **what content
  the client enters**, and the client is entering it now. Aligning attribute keys across
  several hundred products is far cheaper before they are typed than after, so the feature
  that constrains data entry goes first and the feature that only changes what visitors do
  waits. It also settles a question iteration 5 left open — the packaging summary and the
  minimum quantity leave the product page's attribute table here ([FR-UNIT-06](requirements.md#fr-unit-06)/[09](requirements.md#fr-unit-09) amended)
  and come back in iteration 7 beside the add-to-cart control, where the minimum is a rule
  on an input rather than a fact about the product.
- Iteration 6 keeps attributes **outside the bulk sync**, as they already are: they are an
  admin overlay under ADR 0022, so a definition can be added without a sync run and a
  filter cannot be broken by one.
- Iteration 7 pulls **[FR-CART-07](requirements.md#fr-cart-07)** forward from the old payment row. A delivery address and a
  pickup choice are checkout, not payment; leaving them out would mean building the checkout
  form twice and an address book that omits the address most customers have. It also adds
  **[FR-CART-08](requirements.md#fr-cart-08)**, a per-product note on a cart line, for goods whose variant is stated in
  words rather than carried by a separate article.
- A client review of the ordering flow (2026-08-23) reshaped iteration 7 without moving its
  boundary. A cart line can **change its unit**, which is a conversion rather than a relabelling
  and so is spelled out in [FR-CART-02](requirements.md#fr-cart-02), and the unit a customer chose is never normalized away.
  ⚠ Both halves of that sentence were reversed within the iteration — see the note below.
  The **shipment estimate covers every unit**, not only whole boxes ([FR-UNIT-11](requirements.md#fr-unit-11) amended) — the
  client wants a carton count and a weight on a piece order too, and accepts that it is
  approximate. **[FR-CART-09](requirements.md#fr-cart-09)** is new: an order names the party it is for, because a sole trader
  may buy privately and a private customer may be buying for a company, and which it is decides
  the paperwork and can decide the price. **[FR-CART-10](requirements.md#fr-cart-10)** is new too: a cart is expected to sit in
  a browser for weeks, so it says what changed while it waited. The **line note** turned out to
  describe a whole line rather than to split one ([FR-CART-08](requirements.md#fr-cart-08) rewritten), which removes the
  identity machinery it would otherwise have needed, and it is never mandatory. Checkout is
  **one prefilled form** (ADR 0039), not a wizard: a manager reviews every order anyway, so the
  form's job is to be quick. And staff views of an order read in **pieces** ([FR-UNIT-04](requirements.md#fr-unit-04)
  amended), which is what the source system prices in.
- Address entry is the one field ADR 0039's prefill cannot help with, and it is also what decides
  a delivery rule, so **[FR-CART-11](requirements.md#fr-cart-11)** (suggestion behind a per-deployment port) and the
  free-delivery minimum in [FR-CART-07](requirements.md#fr-cart-07) land together rather than a release apart: a threshold
  keyed off a postal code is only as reliable as the postal code, and suggestion is what makes
  that field trustworthy. Both stay advisory — no order is refused for missing a threshold, and
  no delivery price is computed (ADR 0040).
- Late in iteration 7 the units model was re-cut twice (issue #141). `minPieceQty` had been
  serving as both the minimum and the increment, which made a shop that will not ship fewer
  than 24 also refuse to sell 30: **the pack is now the increment and the minimum only a
  floor** ([FR-UNIT-03](requirements.md#fr-unit-03) amended, ADR 0035 amended). That exposed the deeper framing problem —
  a unit was a quantity dimension, so two packs could not be _shown_ as boxes without becoming
  a whole box, and [FR-CART-02](requirements.md#fr-cart-02) had grown a confirmation prompt to cover it. **A unit is now a
  lens on an integer piece count** ([FR-UNIT-01](requirements.md#fr-unit-01)/[07](requirements.md#fr-unit-07)/[10](requirements.md#fr-unit-10) amended, [FR-CART-02](requirements.md#fr-cart-02) rewritten, ADR 0042,
  superseding part of ADR 0038): the quantity is always pieces, the unit only decides how it
  reads, and a line of two packs of a ten-pack box reads 0.2 bx. It was affordable because
  v1.5.0 was still untagged and the cart and order contracts had never shipped.

- A review of the checkout form (2026-08-27) reversed the central decision of ADR 0039
  before it shipped. The invoiced party had been a property of the **address** — choosing
  a row named the party — which fails the moment a customer is invoiced to one party at
  another's saved address: the screen contradicts itself, and "save this address" would
  file an identity nobody typed. The party is now **a field of the order** ([FR-CART-09](requirements.md#fr-cart-09)
  reworded), in three answers — the account's own, another person, another company — and
  `addresses` lost `companyName`, `companyId` and `phone`: registration already collects a
  company's name (which is the gap ADR 0039 was filling), and the order already carries
  the number a manager rings. Bank transfer therefore needs a **company** party
  ([FR-CART-04](requirements.md#fr-cart-04) reworded). ADR 0039 was rewritten rather than amended — it had never
  shipped, so its amendment trail would have been a record of drafting — and iteration 7's
  unreleased migrations were squashed into one.
- Two requirements outside the cart landed in iteration 7 because the cart is what
  exposed them. **[FR-CAT-06](requirements.md#fr-cat-06)** is the card/row choice: a buying control on a listing tile
  makes a dense row worth having, and a shop ordering from a familiar catalog scans rows
  faster than cards. **[FR-ATTR-11](requirements.md#fr-attr-11)** lets a category declare which filterable attributes its
  listing offers and in what order (ADR 0037 amended) — declaring an attribute filterable
  catalog-wide had meant every listing that carried it offered it, which is right for a
  category whose products share a vocabulary and wrong for one that does not. Both are
  additive; neither changes what the client has already entered.
- A first pass on the real deployment (2026-08-29) found the checkout asking
  for things that locale does not have. **Whether an order carries an invoice address
  is now deployment config** (`billingAddressEnabled`, [FR-CART-07](requirements.md#fr-cart-07) reworded, ADR 0039
  amended); off, a delivery gives one address and a collected order none, and the
  order's `billing*` columns are nullable rather than filled with blanks. **Cash is no
  longer offered for a company** ([FR-CART-04](requirements.md#fr-cart-04) reworded) — the mirror of the rule that
  already made bank transfer company-only. And the **preferred date** offers working
  days from the next one onwards; the stricter lead times the shop actually keeps
  (an order placed at a weekend is ready on the Tuesday) are deliberately not modelled
  yet, and neither is a holiday calendar.
- Iterations 8–10 were inserted ahead of order processing (2026-09-03), which moved from
  row 8 to row 11. All three change **what the client enters into the catalog**, and the
  client is still entering it — the same argument that gave units of sale and attribute
  filtering their own iterations. They are three iterations rather than one because each is
  the size of iteration 5 or 6 on its own, and because bundling them would mean building the
  cart's validation, the buying controls and the admin grid against three unsettled models at
  once. They are deliberately small after iteration 7, which was not.
- Iteration 8 sequences first because it is the only one of the three that needs **no data
  entry**: stock arrives from the sync, so it can ship while the client is still typing
  packaging and attributes. Sets and documents are entered by hand, so the sooner each ships
  the sooner that entry can start — which is also why neither waits for order processing.
- The **work-awaiting indicators** ([FR-WORK-\*](requirements.md#fr-work)) ride in iteration 8 rather than with order
  processing, where they were first proposed. Three consumers already exist — registrations
  awaiting approval since iteration 4, products awaiting publication since 5, orders awaiting
  payment since 7 — so the mechanism has customers the day it ships, and each later iteration
  registers a count instead of retrofitting one into a finished screen. Nothing is
  acknowledged and no table records that it was: every count is a query over state that is
  already there, so it appears when the work does and clears when the work is done (ADR 0046).
  The customer half of [FR-WORK-04](requirements.md#fr-work-04) ships with **no source yet**: an order is only ever written
  in the one state that waits on the shop, and the states that wait on a customer arrive with
  order processing in iteration 11. Their marker therefore stays dark until then — which is
  the honest reading of "a count clears when the work is done", since nothing today records
  that a customer has done anything for it to clear on.
- Iteration 9 stores a set as **undirected edges between two products** rather than as a named
  group: the client's own case is a cup paired with two lids, where each lid is sold with the
  cup and not with the other, which no partition of the catalog expresses (ADR 0047). Pairings
  are entered on the product form and saved with it, from either side; a bulk sync neither
  creates nor clears them, so the client can start pairing before the automated feed exists.
  The cart's check **allocates** cover rather than summing it: two products sharing one
  counterpart cannot both be covered by the same pieces, which is a bipartite matching and not
  an addition. An unsatisfied cart is advisory, with `catalog.pairingsEnforced` for a
  deployment that wants it refused — the API applies the flag too, so it is a rule and not a
  disabled button.
- Iteration 10 keeps a document's **file, dates and product links on one row that is edited in
  place**: replacing the file is how a re-issued certificate supersedes the one before it, so
  there is no supersession chain and no version history to inherit the links that were entered
  by hand (ADR 0049). Expiry only hides — an expired document leaves the storefront and stays
  in the admin list, marked, until somebody replaces or deletes it, because an auto-deleted row
  would clear the warning without the certificate being renewed. Expiring (within a fixed
  thirty days) and expired are counted as **one figure of work**, since a document crosses from
  one to the other with nobody touching it. The bytes are stored **unmodified** beside the
  media store rather than through it: the image pipeline re-encodes, and a re-encoded
  certificate is not one (ADR 0048).
- Iteration 11 is what a manager does with an order once it exists. Its shape came out of a
  planning round (2026-09-06) that asked what a semi-automated shop actually does, and settled
  three things. **An order's lifecycle and its payment are two facts, not one chain** (ADR 0050):
  cash on delivery is paid after the goods are handed over, so any single status running
  "awaiting payment → paid → ready" is wrong for a third of orders, and encoding the exception
  produces a state per payment method. "Ready for pickup" and "handed over for delivery" are one
  state read two ways, the same lens trick as ADR 0042. **An order is a thread of versions**
  (ADR 0051): every change and every move writes one, so the thread is the order's history and any
  point in it reads back whole, and the reference quoted on the phone and the mailed link both
  survive. A change is **not** a state — a first cut had an `adjusted` acceptance beside
  `approved`, which made changing a request silently accept it and needed a special case for an
  order already packed. An adjustment may change everything the checkout asked — lines, prices, the
  price list the order is read from, fulfilment, addresses, party, payment method, contact — and
  nothing the customer wrote in their own words ([FR-ORD-03](requirements.md#fr-ord-03) amended 2026-09-08); it is offered
  wherever the order stands, since a shortage found while packing is exactly the case it exists
  for. **The customer's view of the order is a pointer; the mail is a
  decision** ([FR-NOTIF-03](requirements.md#fr-notif-03) amended 2026-09-08): the pointer follows every move, so their page
  says where the order actually is, and every move and change carries a "write to them" tick —
  offered ticked for news they have not had, clear for a step back or a second pass through a
  state they already know. A finished order reopened, corrected and finished again therefore
  mails nothing without somebody saying so, and a first cut that inferred the same thing from a
  frozen pointer was dropped: it mailed a step back with wording that announced a step forward,
  and silenced an order reopened for a real reason. What the customer was told is the newest
  version stamped as mailed, which is not the same question as which version they are on;
  telling them afterwards is still a button. Recording the money rides on the same
  confirmation, since a cash handover and the completion that records it are one event.
  Two screens follow from the thread: the one where an order is **answered**, and
  a read-only address for **one version**, which shows exactly what the customer sees with the
  facts only the shop has beside it. The cost of the thread is a copied snapshot per move — 8–10 kB
  for an ordinary five-line order walked to completion, against 2–3 kB unversioned — and the way
  out, if an integration or a hundred-line order ever makes that matter, is to stop copying items
  for a move that changed no line (ADR 0051). **Documents are generated
  but replaceable** (ADR 0052): a deployment whose back-office already produces the real paperwork
  supplies that file, and the generated summary is what a deployment without one gets. Two things
  were settled when it was built (2026-09-09). Order documents are **private** — read through the
  API under the order's own three ways in, never off the public prefix product certificates are
  served from, because the file names a customer. And supplying one **writes no version**: a file
  arriving changes nothing the order says, so telling the customer about it is its own repeatable
  act, which is also the only move available to a manager who accepted an order and then remembered
  the slip. Which version the customer sees and which they were last written to about were pulled
  apart at the same time: they are two facts, both always on the screen, and either can be put right
  afterwards — the earlier design only offered the button when it judged something unannounced, so a
  manager who cleared the tick on a move had no way back.
  That message is what the exchange will lean on, since a back-office that cannot produce its
  invoice until after it has accepted an order otherwise leaves the customer with an acceptance and
  no way to pay; where it _can_, the adapter's rule is to supply the document before the version
  that announces it, and one mail carries both. Transitions are written as service operations with
  the role table stated once, which is the only thing iteration 11 owes iteration 12.
  Three smaller things closed the iteration (2026-09-09). **The money that waits on the shop is its
  own queue**: an order handed over and not recorded as paid is the one piece of work neither axis
  names alone, so it is counted, filtered and marked amber on the row — and the rest of the payment
  column dropped to a quiet tone, because a colour spent on a fact that stays true for days stops
  meaning "act now". **Switching an account off stopped taking its password**, which deletes the
  wart ADR 0032 documented rather than describing it again: deactivation is access removed, the
  account comes back the one its owner had, and neither direction writes to them; an account that
  never chose a password comes back awaiting one, and staff send it a link — the same link the
  login form sends, from one place. And **accounts got journeys of their own**
  (`docs/account-lifecycle.md`), reusing the facility the order ones were built on, because "no mail
  was sent" is exactly the kind of claim no single-endpoint test makes.
- Iteration 12 was re-cut on 2026-09-10, before any of it was built. It had been written as a
  **two-way** exchange in one release; it is now the **catalog direction only**, and the order
  exchange is iteration 13. The reason is that the catalog direction is where the unknowns are —
  an external format nobody here has parsed, an adapter that is called rather than calling, and a
  machine credential the platform has never issued — and every one of those is answered by
  building the one-way feed end to end. Designing the order exchange against a feed that does not
  yet run would be designing against a guess. It also splits an iteration that was, laid out
  honestly, larger than iteration 7.
- Iteration 12's own ordering puts the **platform ahead of the adapter**. Machine credentials
  ([NFR-SEC-09](requirements.md#nfr-sec-09)), the headless run ADR 0026 specified and deferred, the ownership switch
  ([FR-ADM-10](requirements.md#fr-adm-10)) and the sync log ([FR-ADM-09](requirements.md#fr-adm-09)) need nothing from the source system's format: they
  are exercised with an HTTP client and shipped whether or not the adapter ever exists. That is
  not only sequencing convenience — a deployment with no source system at all still gains an
  automatable import, and the manual upload stops being an unguarded second writer. Only two
  seams depend on what a real export looks like, and both are data rather than design: the
  numbers in the commit policy, and the list of fields the exchange owns.
- The **adapter is a private sidecar**, the third such container after the address suggester and
  the payment one, and the format it speaks is not named here for the same reason the suggestion
  provider is not. Two rules from ADR 0054 shape everything else. It is **called by the source
  system**, not called by us — which inverts the suggestion sidecar and is why it is stateful,
  why it holds a volume, and why its failures have to be loud rather than silently degrading.
  And the platform models **one identity per entity** — `sourceId` is the source system's key
  and nothing else, as it always was. Whatever further bookkeeping that system's own
  identifiers require belongs to the adapter, so the platform gains no column, no second
  identity for an order line to snapshot, and no format knowledge at all. The one thing the
  import contract carries no way for a run to say a row's key _changed_, either. That was
  planned and dropped before it was built: a key the source system re-issues is rare enough
  that a feed which renames one is a thing an operator handles rather than a path the
  contract carries. A run that meets a renamed key reads it as a create plus a soft delete,
  so the way to rename one is to take the catalog back, correct the key in the product
  editor, and hand it over again — which needs no deploy, because the ownership switch is
  the same one that turns the feed off. What the platform does not promise, and should not,
  is that the source system keeps its own keys consistent.
- What the exchange owns and what the shop owns is settled in iteration 12 rather than left to
  accumulate: the source system owns identity, name, category, price and stock; the shop owns
  everything a customer reads — descriptions, images, attributes, documents, pairings. Images are
  named explicitly because they are the case that looks like an omission and is not: the source
  system holds none, so they are admin-owned for good and the import contract has no image field.
  Attributes and packaging stay admin overlay, as iterations 5 and 6 already decided.
- A **price became a (product, price list) row** inside iteration 12 rather than after it
  (ADR 0059). The base price had been a column on `products`, which the adapter's mapper would
  have had to be written against — and rewritten a release later, over a table the exchange was
  by then actively writing. Two facts from the real export forced it rather than tidiness: the
  source exports products and prices as separate files, so a product legitimately exists before
  any price does; and a list that prices only part of the catalog silently charges everyone else
  the guest price, which the old shape could not even express as a question. With the column
  gone, "the default list" became a **badge one price list carries** rather than a reserved key,
  so which list guests and untiered accounts are charged is an admin decision that can be moved
  ([FR-AUTH-05](requirements.md#fr-auth-05) amended) — and moving it unpublishes what the newly badged list does not price,
  rather than refusing the move. It ships inside v1.10.0: the migration applies unattended, so
  it is a minor release under ADR 0044.

- **FR-ORD-06 was deleted and replaced by [FR-ADM-10](requirements.md#fr-adm-10)** (2026-09-10). The switch it asked for —
  turn the platform's own order transitions off while an external system owns them — is the same
  mechanism as the one the catalog needs, and writing it twice would have produced two unrelated
  toggles for one idea. [FR-ADM-10](requirements.md#fr-adm-10) is that mechanism with an **area**: the catalog now, order
  processing in iteration 13, which adds a value rather than a switch. It is a rule and not a
  disabled button — the API refuses a write to an externally owned field, and the greying-out in
  the admin panel only explains the refusal before it is hit. It also resolves what looked like a
  contradiction: the manual upload is not retired when the feed exists, and the way an operator
  gets it back when the feed breaks is to turn the ownership off, which needs no deploy.
  Maintenance mode needs no change to sit beside it — [FR-ADM-04](requirements.md#fr-adm-04) has only ever gated the public
  storefront and its read APIs, so a machine run populates a deployment that has not opened yet.
- Iteration 14 is the order exchange ([FR-ADM-08](requirements.md#fr-adm-08)), deferred out of 12 above and pushed one
  further by the 13/14 swap below. Three rules were
  agreed when it was first planned and still hold: **ownership, not conflict resolution** — the
  platform records what the customer submitted, the source system owns processing once an order
  has been exported, and nothing is merged; **the platform's status vocabulary stays coarse and
  the adapter maps onto it**, collapsing however many intermediate steps the source system moves
  an order through into the one transition a customer should read; and **updates are idempotent
  and forward-only**, since a polling adapter will re-send and every move it writes back has to
  state whether the customer hears about it ([FR-NOTIF-03](requirements.md#fr-notif-03)). Two more were settled in advance: an
  exchange writes as **the integration's token**, never as a person — a revision an outside
  system wrote carries no author today, and gets a `source` of its own when there is something to
  write it (an operator's name in the other system travels as an opaque label and is never
  resolved to a platform account); and a customer cancellation on an exported order is an
  export-shape question, since forward-only write-back would otherwise overwrite it silently.
  Iteration 11 left this iteration exactly one debt and paid it: transitions are written as
  service operations with the role table stated once.
- The **price basis was removed** mid-iteration (2026-09-11, ADR 0058), which was not planned
  into iteration 12 and earned its place from the real export: the source system quotes per unit
  of measure, so the assumption the basis encoded — that a price may be exact only per lot — is
  false. It is taken here rather than later for two reasons that both belong to this iteration.
  The basis is the **denominator of an owned price**, so an admin could re-price an externally
  owned product without touching a field the ownership rule covers ([FR-ADM-10](requirements.md#fr-adm-10)); and the tier
  price refactor that follows it in this iteration would otherwise have to decide whether a
  denominator belongs on `products` or on every price row. [FR-UNIT-04](requirements.md#fr-unit-04) and [FR-UNIT-10](requirements.md#fr-unit-10) are
  rewritten, and [FR-ADM-06](requirements.md#fr-adm-06) keeps the publication gate on a different argument.
- **[FR-CAT-01](requirements.md#fr-cat-01) was amended late in the iteration** (2026-09-15), for a reason only the feed
  produces: the sync creates a category before any of its products are published and empties one
  by regrouping upstream, so the storefront had to say what an empty grouping is before an
  unattended feed could be allowed to make them. A category with nothing publicly visible beneath
  it is now absent from the overview, the navigation and the sitemap, and stays editable in the
  admin panel throughout. The policy gained two ceilings alongside it — categories created and
  categories emptied — which are defaulted config keys and so version-neutral.
- Two operability requirements ride with iteration 12 because it is the release that makes them
  urgent — [NFR-OPS-06](requirements.md#nfr-ops-06) (what a deploy costs in downtime, how to see it failed, how to roll back)
  and [NFR-OPS-07](requirements.md#nfr-ops-07) (what a half-finished sync leaves behind). The second is largely already true:
  ADR 0026 applies a run in one transaction, so the failure mode it names cannot produce a
  half-applied catalog. What iteration 12 adds is making the failure **visible** — a run that
  died in the adapter, before it ever became a run, is recorded as a failed one rather than
  vanishing.
- **Online card payment is deferred indefinitely** (2026-09-18). It had held a numbered row since
  it was deferred from iteration 11 (2026-09-06) and been pushed twice since — by the
  iteration-12 split and by the 13/14 swap — which is three rounds of moving a row that was never
  ready. It is blocked on something that cannot be built: a merchant account the
  shop does not yet have. It is also the least urgent of the three — nothing about the current
  flow needs it, since a card payment arranged with the manager is already a recorded method —
  and the most speculative, since the provider is unchosen. Sequencing it after the source-system
  exchange means it is designed against a live order flow with real orders in it, and that flow
  does not exist yet. So it stops being a row with a tag on it and becomes a **gated**
  one: it is built when the shop is live, has handled real orders through the manager's hands,
  and somebody has asked to pay by card — at which point the provider is chosen against a real
  volume rather than a guess, and the fee is weighed against orders that happened. Nothing about
  the requirement changes, only when it is answered. `card-later` is
  therefore **not** renamed: it accurately names an offline arrangement, and an
  online provider adds a second method beside it rather than redefining the first. It is offered
  to a private customer only, though: a company is invoiced, and an offline card arrangement
  leaves no more paper than cash does ([FR-CART-04](requirements.md#fr-cart-04) amended 2026-09-08, ADR 0039).
- **A second sign-in step** (2026-10-07, iteration 16, [FR-AUTH-12](requirements.md#fr-auth-12), ADR 0066). Some
  deployments may authenticate their users only in a few ways, and proving the account's
  mobile number is the one the platform can offer by itself. Registration already
  asks for that number, so the step asks the customer for nothing new. Signing in through an
  external identity provider was weighed and set aside: it would make an account with a third
  party a condition of ordering. It could still be added later as another kind of second step.
  It starts with the API applying the deployment's phone rule, since the step can only
  use a number in canonical form. The proof goes either way,
  a code to the number or a call from it, because where operators charge for a sender
  name the call is far cheaper. The real provider comes last, behind a generic HTTP
  adapter for each kind.
- **Backups leave the host on their own** (2026-10-09, iteration 16,
  [NFR-OPS-04](requirements.md#nfr-ops-04) amended, ADR 0067). Until now the copy off the server was
  a command somebody had to remember, so losing the server could lose every backup with it. A
  shop about to go live cannot rest on that. Each night's database dump and file archive now
  leave as one encrypted pair, for any S3-compatible storage the deployment names. The server
  can add to that storage but cannot delete or replace what is there, so whoever takes the
  server cannot take the backups too. A disk beside the server was set aside, because it shares
  the server's fate. Whether a deployment sends its backups anywhere stays its own setting, and
  the short-lived demo still takes none.
- **The exchange may take back a customer's cancellation** (2026-10-11, iteration 16,
  [FR-ORD-02](requirements.md#fr-ord-02) and [FR-ADM-08](requirements.md#fr-adm-08) amended, ADR 0062 amended). A customer who
  called an order off and then rang the shop for it had no way back while the back office owned
  orders: the panel moves nothing then, and every write-back was refused. That is the outcome
  the exchange was already spared for its own cancellations. A write-back may now reopen one,
  but only by saying so, so an export that never learned of the cancellation is still refused,
  and only when it writes to the customer and moves their page. The new field is optional, so
  adapters that never send it behave as before.
- Still open, to be decided before their iteration rather than now: whether audit records and usage
  metrics (page and product views, search-to-order funnels) are worth persisting beyond the log
  aggregation [NFR-OPS-03](requirements.md#nfr-ops-03)/[05](requirements.md#nfr-ops-05) already provide; and a security assessment pass across the whole
  feature surface once the machine endpoints exist, which is a release activity rather than a
  requirement.
- Client reviews v1.0.0 on the **dev** environment only. Frame that feedback round as
  catalog/content/UX review — no accounts or cart exist yet, and prices are default-list only.
- SSR and sitemap ([NFR-SEO-01](requirements.md#nfr-seo-01)/[02](requirements.md#nfr-seo-02)) are built in iteration 2, but the dev environment stays
  `noindex`; indexing is enabled only when prod goes live.
- Maintenance mode ([FR-ADM-04](requirements.md#fr-adm-04)) is the go-live gate. A deployment boots with it **off** (the
  default runtime setting); the admin logs in — the login route stays reachable — flips it
  **on** to populate catalog and content behind a 503'd storefront via [FR-ADM-01](requirements.md#fr-adm-01)-03, then flips
  it **off** to launch. The brief window before it is first switched on is harmless: prod DNS
  is not public and dev stays `noindex` until launch.
- Iterations 13 and 14 were swapped (2026-09-15). Order exchange had held row 13 since the
  iteration-11 planning round; customer exchange did not exist as a requirement at all, because
  the source system's stock site-exchange setting carries a catalog and orders and nothing else,
  and the platform's own assumption since iteration 2 had been that only the catalog ever
  arrived from outside. An upgrade over there made a fuller exchange possible, and asking what
  a fully source-driven deployment would still need a person for surfaced the gap: **iteration
  12 handed over the prices but nothing hands over the tier**. A price arrives keyed by
  `price:<key>` ([FR-AUTH-05](requirements.md#fr-auth-05)), and which key a given customer is charged is still assigned by
  hand here — a half-closed loop already running in production. Closing it first follows the
  rule that has ordered this roadmap since iteration 5: the thing that constrains the data goes
  before the thing that consumes it. The practical argument points the same way — with no
  `sourceId` on an account, every order exported first would have the source system invent a
  counterparty from the order's party fields, and the customer exchange would arrive a release
  later to reconcile duplicates it caused itself.
- Iteration 13 is where the **ownership switch stops being a catalog feature**. ADR 0056 built
  it with an area and one value; customers is the second, orders the third, and each is a value
  rather than a mechanism. The sync run table gains an `area` beside them rather than being
  split in three: the run lifecycle, the staged reasons, the actor, the counts, the
  state-change notifications (ADR 0057) and the work-awaiting count ([FR-WORK-02](requirements.md#fr-work-02)) are the same
  in every area, and only the row payload and the owned-field list differ — and those already
  live in the contract layer. The **catalog's machine endpoint does not move**:
  `/machine/sync/runs` shipped in v1.10.0 and an adapter is being written against it, and
  renaming it would be a major under ADR 0044 for the sake of a tidier URL. What did not
  survive the build is the other half of that sentence — that the area would travel in the
  _body_ of one shared endpoint. The customer exchange took **its own** paths
  (`/machine/sync/customers/...`) and its own token scope instead: a machine route names one
  capability and has to check it before reading the body, and a credential that may write
  customers must not reach the catalog by changing a field in a payload. Nothing moved; a
  second surface was added beside the first.
- The **health mails are shared machinery with unshared words** ([FR-NOTIF-09](requirements.md#fr-notif-09)). One
  notifier serves both areas and the change-of-state rule ADR 0057 argued for is unchanged, but
  each area is read against its own last run and writes its own sentences: two feeds that break
  independently must not clear each other, and "Catalog update failed" about an account import
  is wrong in the subject line, which is the only part of a mail that is certainly read. The
  catalog's fourth message — products that arrived unpublished — has deliberately **no customer
  counterpart**: an invited account has already been sent its own set-a-password link
  ([FR-ADM-13](requirements.md#fr-adm-13)), so there is no queue on anybody's desk to announce. Who reads them did
  _not_ split with the wording: FR-NOTIF-09 names the admin, and a manager's readership of
  customer runs ([FR-ADM-09](requirements.md#fr-adm-09)) is the panel, which is the channel that works when SMTP does
  not.
- The customer exchange is stated as a **capability rather than a field list**: the adapter can
  do everything a manager can do to a customer account and an order, and while the area is
  owned the admin panel's side of it is closed completely rather than field by field. A first
  cut enumerated the columns the source system may write — tier, company name, registration id
  — and drew the line at "who may sign in", keeping approval here on the grounds that no field
  over there maps onto it. That was answered by making one: an account state on the source
  system's own customer record, which is where the decision belongs if the goal is a deployment
  nobody administers by hand. The field list went with it, because enumerating columns is the
  wrong shape for "do what the manager does" and would have needed extending on every iteration
  that gives a manager a new button.
- The line that survived the reframe is **narrower and sharper: the exchange never issues a
  credential.** It can ask for an account, and the platform creates it in the state a manager's
  approval creates it in and sends the person their own set-a-password link. It cannot set a
  password, and it cannot delete — deleting an account is the account holder's own act under
  [FR-AUTH-06](requirements.md#fr-auth-06), irreversible, and a mis-mapped key in a feed must not be able to destroy who
  somebody was. A removal on the source system's side deactivates instead, which is reversible
  and says what the shop actually means.
- **Deletion stops at the platform boundary, and the wording says so.** An earlier draft had it
  travelling outward as an erasure the receiving system was expected to honour, which is a
  promise the shop would have to keep by hand and the platform cannot verify — and the source
  system has its own retention obligations for the same relationship. So deleting an account
  means what it can mean here: no sign-in, no mail, personal details cleared, reported outward
  as withdrawn and no further claim made ([NFR-LEGAL-08](requirements.md#nfr-legal-08)). The cleared row **keeps the source
  system's key**, which looks like the opposite of erasure and is what makes the erasure hold:
  without it the next run meets a customer it has no account for and creates one, mailing a
  person who asked to be gone. It also means the outcome is honestly a closed and cleared
  account rather than anonymity, and the privacy page has to describe it in those terms.
- Two things stay outside the switch. **A staff account is not a customer** — roles, and the
  administration of admin and manager accounts, are portal administration with no counterpart
  in the source system, so an admin can always appoint another admin. And the **screens stay
  readable** while every action on them is refused: staff must be able to see what a customer
  sees, and the counts of work awaiting attention are read from exactly those rows.
- Approval moving outward has a **cost worth stating**: a registration a manager used to answer
  in seconds now waits for the next exchange and for somebody to look at it over there. The
  recovery path is the one ADR 0056 already documents — take the area back, approve by hand,
  hand it over again. A declined registration is **deactivated** rather than given a state of
  its own, which keeps the work-awaiting count honest without a fifth account state that reads
  identically to the fourth.
- There is deliberately **no manual import for orders** and **no catalog export**. An order is
  a thread of versions with a customer pointer, snapshotted prices and a notification decision
  per move (ADR 0051); a file of state changes is a worse order screen, and ADR 0056 already
  documents the recovery path as taking the area back and working the order by hand. A catalog
  export was considered for symmetry with the customer one and dropped: ADR 0054 states that no
  direction writes catalog content back, and "the screens should match" is not a reason to
  amend it. Customers get a manual import because they have a case the catalog's fallback
  argument does not cover — a go-live with several hundred existing customers whose tiers are
  already settled over there.
- Sync becomes **three screens rather than one with a filter** (2026-09-16, ADR 0060): the catalog, the
  customers and, later, the orders each get their own slug and their own way in from the admin
  panel, because who may read them differs ([FR-ADM-09](requirements.md#fr-adm-09)) and a manager should not arrive at a log
  whose first half is refused. A run's own page keeps its existing path — a staged-run link that
  has already been mailed must not stop working, and a run id says which area it belongs to. For
  the same reason the **work-awaiting count splits per area**: a staged catalog run is an
  admin's, a staged customer run is a manager's too, and one figure covering both would show a
  manager work they cannot finish ([FR-WORK-02](requirements.md#fr-work-02)).
- The customer exchange **issues no credential and never deletes** (2026-09-16, ADR 0061). It can
  ask for an account; the platform creates it in its own invited state and mails the person the
  same set-a-password link a manager's approval sends ([FR-ADM-13](requirements.md#fr-adm-13)), so no password ever travels in
  a feed or sits in a staged run. A removal upstream maps to a **deactivation**, and an account
  the holder has closed themselves keeps its source key so that the next run asking for that
  customer is refused rather than obeyed ([FR-ADM-15](requirements.md#fr-adm-15)) — a deletion the next run could undo is
  not a deletion. It also means what [FR-AUTH-06](requirements.md#fr-auth-06) produces is a closed and cleared account
  rather than anonymity, which the privacy page has to say in those words.
- The **machine surface is the one thing not parameterised by area**: the customer exchange gets
  its own paths (`/machine/sync/customers/...`) and its own token scope rather than an `area`
  field on the catalog's, because a machine route names the one capability it needs and the guard
  checks it before the body is read. A credential that receives a price list should not also be
  able to invite people into accounts. The paths already published are untouched, so the v1.10.0
  adapter keeps working.
- **Registering stays the person's own act, so the exchange needs a way to meet them halfway**
  (2026-09-17). An account somebody creates on the storefront carries no source key, and matching
  is by key alone — so nothing the owning system sends can ever reach it, and a registration can
  sit in `pending` that neither side is able to approve: the other system cannot see it, and
  every staff action on a customer is refused while the area is owned. Two things close that,
  and the third makes them usable. A run may **claim** such an account by email address
  ([FR-ADM-17](requirements.md#fr-adm-17)) — once, off by default, shown in the preview as its own kind of change, and
  staged for a person unless the deployment has said otherwise, because the risk it carries is a
  typo'd address upstream taking over a real customer's account. An admin may set the key **by
  hand** in the account editor, as they always could for a product, which is why the catalog
  never had this deadlock. And the machine surface gains its first **read**
  ([FR-ADM-18](requirements.md#fr-adm-18)): until now it was write-only, so the flow where the
  source system creates a counterparty for a new registrant and hands the key back could not
  physically happen, while [FR-ADM-15](requirements.md#fr-adm-15) and [NFR-LEGAL-07](requirements.md#nfr-legal-07)
  already described account details as travelling outward. The read is its own token capability
  and answers whether or not anybody owns customers — the case it exists for is precisely the
  one before the hand-over.

- **Ownership is presented as one shop, stored as areas.** An operator handing everything over is
  doing one thing, so the panel offers one switch that moves every area and a badge that says the
  shop is externally owned rather than listing the areas one by one; but the stored setting stays
  one value per area, and the audit still records the area each one moved ([FR-ADM-10](requirements.md#fr-adm-10)). A fourth
  stored "everything" flag would be a value that can disagree with the three beneath it, and an
  audit row naming no area would leave a gap in the history of the area it moved. So the master
  switch is a read over the areas and an action across them — one request, one transaction, one
  row per area that actually changed, shown as a single entry.

- **The order exchange is two capabilities, gated differently** (iteration 14, planned
  2026-09-17). Reading orders outward is not gated on ownership and writing them back is, which
  looks inconsistent and is not: the read exists for the stretch _before_ a hand-over — a system
  cannot be given work it has never been allowed to see — while a write is the work itself, and
  two writers is the one thing [FR-ADM-10](requirements.md#fr-adm-10) exists to prevent. The customer read settled the
  same question the same way a release earlier ([FR-ADM-18](requirements.md#fr-adm-18)). Three rules the iteration
  inherits rather than decides: an exchange writes **at most one version** of an order — status,
  content and money arrive together and the customer reads one event, not three — every write
  **states whether the customer hears about it**, since a polling source re-sends and the
  platform must not infer news from a repeat, and the platform's four states stay coarse with
  the source system's own vocabulary mapped onto them **outside** the platform. The one genuinely
  new rule is about what a write-back may _not_ do: a customer can still call off an unanswered
  order however orders are owned, so forward-only write-back has to meet a cancellation and be
  refused by it rather than silently undoing it.
- **An order write-back is one version, applied as it arrives** (2026-09-18, ADR 0062). The rule
  the iteration inherited — at most one version per exchange — turned out to carry two more with
  it. An order run is **never staged**: the catalog and the customer book have a person in this
  shop as their fallback owner, so "wait, somebody should look at this" is a real instruction,
  while an order handed to an external system has nobody here placed to answer it, and a source
  polling every few minutes would file a run per cycle for a queue nobody could clear. And a
  batch is **not a transaction**: one instruction refused refuses that order alone, because
  all-or-nothing would have a source re-send forty answered orders to retry three. The write-back
  may change an order's **lines and nothing else it says** — the contact, the party and the
  addresses came from this platform in the first place and are the customer's own answers to its
  checkout, so an exchange overwriting them would be answering for them. Whoever acted in the
  owning system travels as an **opaque label** beside the version, never resolved to an account
  here ([FR-ADM-08](requirements.md#fr-adm-08)).
- **The shop's own paperwork arrives as bytes, outside the run** (2026-09-18, [FR-ORD-05](requirements.md#fr-ord-05)
  amended). The source system prints the payment invoice already, and its exchange format has no
  slot to carry a file — so the adapter posts the real document to a plain upload rather than
  handing over data for the platform to redraw. Redrawing it would put a second lookalike of the
  shop's paperwork one container further out, where it could not be reviewed or tested with the
  rest, and the two layouts would drift. The rule that follows: **drawn from data, the platform
  draws it; the real paperwork arrives as bytes.** A document writes no version of the order and
  files no run, which is what keeps "one exchange writes at most one version" intact — so the
  upload is not a second capability either, but the same pen the write-back uses, opening exactly
  when the panel's own upload closes. The adapter's ordering rule is to **supply the file before
  the version that announces it**, so one message carries both; where the back office cannot
  print the invoice until it has accepted the order, the document sends a message of its own
  rather than the acceptance mail waiting for a file that may never come.
- **Two edges of the exchanges that already ship are closed at the start of iteration 14**, before
  any order work, because the adapter is being written against `v1.10.0`/`v1.11.0` now and one of
  them is a live blocker. A source can **read one of its own runs back** ([FR-ADM-09](requirements.md#fr-adm-09) amended):
  a fresher submission supersedes a run still waiting to be reviewed, which is the right
  behaviour and left a scheduled adapter unable to discover that it had happened — it would keep
  sending, keep replacing the run somebody was about to read, and never learn why. Scoping that
  read to the credential's **area** rather than to the credential that submitted the run is what
  keeps token rotation from needing a rule of its own. And a run may **claim an account by the
  platform's own identifier** ([FR-ADM-17](requirements.md#fr-adm-17) amended), not only by email address — the identifier
  is what the outward read hands out, so a system that has already looked at the shop's accounts
  can name the one it means. It gets **its own ceiling** rather than sharing the address one:
  format is not trust — a wrong local mapping still claims the wrong account — but it is stronger
  evidence than an address, and one shared number cannot let a deployment allow identifier claims
  freely while making every address match wait for a person. Both are new scope, so neither can
  ride a patch tag; they are held and released with `v1.12.0` rather than earning an interim
  minor of their own.
- **The order exchange tells the shop two things, not four** (2026-09-18,
  [FR-NOTIF-09](requirements.md#fr-notif-09) amended). The requirement described an exchange that
  breaks, recovers, waits for a decision and brings work to somebody's desk. An order run does
  neither of the last two — it is applied as it arrives or refused instruction by instruction — so
  the area ships the failure and recovery messages and nothing else. Worth stating in the
  requirement rather than leaving as an absence: the wording an area uses is a per-area decision
  already, and "which messages an area has at all" turns out to be one too.
- **The three exchanges get one document that compares them** (2026-09-18,
  [`exchange-areas.md`](exchange-areas.md)). Each area already had a narrative document and, from
  this iteration, a wire-level one — six files that answer "how does this area work" and none that
  answers "how is this area different from the one I integrated last month". The differences are
  where an integrator actually goes wrong: only two areas read outward, only the catalog's
  ownership is partial, only orders can never stage a run, only orders let the sender decide what
  the customer hears, and only orders are keyed by something this platform issued.
- **Iteration 15 is a presentation pass** (2026-09-18), and it is where the roadmap turns back
  to the storefront. Iterations 12–14 were spent on the machinery behind it: three exchanges, an
  ownership switch, a machine credential — none of which a customer can see. With the source
  system able to fill the catalog, the customer book and the order queue, what is left between
  the shop and a buyer is what the shop looks like. The items collected here were on nobody's
  list as requirements because each is too small to have earned an iteration of its own; together
  they are one: **the storefront states what it has, in the places a visitor already looks.**
  They are also unusually independent — no item blocks another — so the iteration can be cut
  short at any point without leaving a half-built mechanism, which is the opposite of how the
  last three were shaped and the reason this one can absorb whatever the go-live turns up.
- The **footer's links elsewhere** ([FR-NAV-07](requirements.md#fr-nav-07)) are configuration
  rather than editable content, on the same argument [FR-ADM-03](requirements.md#fr-adm-03) has
  made since iteration 2: where the chrome links to is the deployment's decision, not a sentence
  in a page body. What is new is that the deployment now supplies a **picture**. The icon is a
  file in the assets mount beside the logo and the fonts, not a path string in `deployment.json`
  — a JSON field holding SVG geometry is a file with the tooling taken away, and a brand mark is
  rarely one path. Drawing it as a mask rather than an image is what lets it take the site's
  accent on hover and keeps a set of borrowed marks reading as one row; a deployment that wants a
  service's own colours is not served by this and is the case to revisit if it ever appears.
- A category gets a **mark of its own** ([FR-CAT-07](requirements.md#fr-cat-07)) rather than
  reusing the picture its card already carried. The two do different work: the picture was a
  photograph in a 16:9 frame, cropped to fill, and the mark is a small square that must read at
  chip size — a cropped photo at 24px is a smear. The flag that would have let the mark **stand
  in place of** the name was dropped while building it: the name is what a visitor reads and what
  a screen reader announces, and a drawing that replaces it is a drawing that has to be decoded.
- **The picture went, and the chip became the whole answer** (2026-09-21,
  [ADR 0063](adr/0063-a-category-is-a-chip.md)), which is the larger half of FR-CAT-07 as it
  ended up. A category was being drawn three ways — an editorial card on the main page, a picture
  tile in the index, a chip in a listing's subcategory navigation — so it had to carry two images
  to be drawn at all, and the picture was the weaker one: a photograph of one arbitrary member
  reads as a product, and the catalog sync never writes it, so the image a category is drawn from
  is the one nobody maintains. The chip is now the only drawing, in two sizes, and the index says
  what it could not before — the **second level by name**, under every top-level chip, with the
  rest of a long list opening in place. The picture itself is gone — column, admin field and
  contract fields — rather than kept dormant, and nothing turns an old photograph into a mark:
  a deployment that curated them backs up its media store before upgrading. The main page shows exactly the same index
  for now, which is honest about what it is until the featured row
  ([FR-CAT-09](requirements.md#fr-cat-09)) gives it something of its own to put above.
- The **category description stops being dead weight**
  ([FR-CAT-08](requirements.md#fr-cat-08)). _Withdrawn 2026-09-30, before it was built._ On a
  second look there is no place on a category page where a paragraph helps a buyer, and a
  search engine writes its own summary of a listing. The column, the admin field and the
  contract field are dropped rather than kept dormant, as the category picture was.
- **Admin counts diverge from the storefront, and that is the bug**
  ([FR-ADM-19](requirements.md#fr-adm-19)). A category listing on the storefront has shown every
  product beneath a category since iteration 2 (Pattern A), while the admin panel counts and
  filters only the products filed **directly** in it — so a parent with all its goods in
  subcategories reads as empty in the panel and full on the website, and the panel is the one
  people trust. The counts become subtree counts and the product filter follows. Two details
  keep it honest. The **delete guard is not a count** — it refuses a category that holds products
  itself or has children at all, which is the foreign key's own rule and stays keyed off the
  direct figures. And the extra **"directly in this category"** filter is offered exactly where
  it can say something a subtree filter cannot: where a category has children **and** products of
  its own. Stated the other way round — a leaf category — the two filters would return the same
  rows, which is a control that does nothing.
- The **conditions page joins the contact page** as a code route with an editable body
  ([FR-NAV-03](requirements.md#fr-nav-03) reworded, ADR 0027 unchanged). It is the same argument
  that page settled: the prose around the facts is content, and the facts themselves — zones,
  thresholds, pickup points, payment methods — are structured deployment configuration that
  checkout already reads. Typing them into a rich-text body would file the shop's delivery terms
  in two places and let them disagree, and the copy a customer reads before ordering is exactly
  the one that must not. Checkout keeps its own zone hint, which answers a narrower question — what
  this address costs — and is not a substitute for the whole table.
- **Search gains a picture, a price and categories**
  ([FR-SEARCH-06](requirements.md#fr-search-06)/[07](requirements.md#fr-search-07),
  [FR-SEARCH-02](requirements.md#fr-search-02) reworded). The suggestion list was deliberately
  bare in iteration 3 — names only, cheap enough to call per keystroke — and the catalog has
  since grown families of products whose names differ by a word. Two consequences are worth
  naming in advance. A price is **per viewer** ([FR-AUTH-05](requirements.md#fr-auth-05)), so the
  suggestion endpoint stops being the same answer for everybody and cannot be cached across
  accounts; it is the tier resolution the listing already does, on a shorter list. And a
  searchable category is bound by [FR-CAT-01](requirements.md#fr-cat-01)'s visibility rule — a
  category with nothing publicly visible beneath it is absent from the overview and the sitemap,
  and must be absent from the suggestions too, or search becomes the one door into a grouping the
  rest of the storefront hides.
- **Search reads a query on a second keyboard layout** ([FR-SEARCH-08](requirements.md#fr-search-08)),
  named per deployment from the layouts `convert-layout` ships. It maps key positions only, one
  character to one, which is why it is a small addition. Spelling a word by its sound in another
  alphabet is a different problem, and it is left out. The query is expanded, not the index:
  each word is also read on the other layout, so a word typed on each layout still matches, and
  nothing changes in the schema. Whole words typed on the wrong layout were mostly caught by typo
  tolerance already. What this adds is prefixes while typing (`zirga` → _Yirgacheffe_) and letters
  a layout keeps on punctuation keys (`F'hrmann` → _Fährmann_).
- The **main page gets a featured row** ([FR-CAT-09](requirements.md#fr-cat-09)): five
  products, the admin-marked ones first and the rest of the places filled at random, rather than
  computed from what sells. Three sources were weighed: manual, most recently published, most
  ordered. "Most ordered" is the one that sounds best and is worst here — it needs order history
  a fresh deployment has none of, it takes a release to become meaningful, and in a shop where a
  manager negotiates prices the best-selling line is often the one nobody needs to be shown.
  Manual is what the client actually wants (this week's arrival, the thing there is a pallet of).
  The fill was first planned as newest-published and became random on the client's word: the
  newest items are the ones a returning customer has already seen announced, and a random fill
  walks the whole range past them over a few visits. Either way the row is never empty and never
  needs maintaining by a deployment that ignores the mark. Out-of-stock products are excluded
  outright, the mark included — a row whose job is to invite a purchase must not open on one the
  shop will refuse. The row is five because five 15rem cards are exactly the page's width: on a
  wide screen it is the five, and narrower screens scroll the same five sideways rather than
  choosing fewer. Its cards are a narrower drawing of the listing's — the picture set in from the edges, the
  unit facts left off — because at full size the row took the first screen and left the
  categories looking like an afterthought. It never moves by itself; a strip that advances on its own needs a pause
  control, fights a thumb mid-swipe, and is the part of a page people learn to skip. Deriving the
  mark later from order data remains open, and nothing here forecloses it.
- **A product can be a set of parts** ([FR-CAT-10](requirements.md#fr-cat-10),
  [FR-ATTR-02](requirements.md#fr-attr-02) amended) — the other half of the sold-together sets
  of iteration 9. A pairing joins two products a cart should hold together; this is one product
  that is physically two things, a cup and its lid on one page at one price, where the
  manufacturer lists them apart. Nothing about selling it changes — a piece is the set, and its
  boxes are already totals ([FR-UNIT-11](requirements.md#fr-unit-11)) — so what it needs is to be
  told apart from the plain cups beside it, and for its attributes to filter. The second is the
  one with a trap in it: stripping any trailing parenthesis would merge "Volume (ml)" into
  "Volume" silently, so only a parenthesis naming one of **this product's** parts is read as a
  part. It is split out when the product is saved rather than on every read, so the filter
  queries still match a key exactly, and a set with a black cup and a white lid is found under
  both colours — one product, counted once under each.
- **The catalogue index becomes a listing** ([FR-CAT-02](requirements.md#fr-cat-02)/[03](requirements.md#fr-cat-03)
  amended, [FR-ATTR-12](requirements.md#fr-attr-12)) (2026-09-26). Once the main page had a
  featured row, the index at `/catalog` was the main page without it. It is now the listing
  one level above any category: every product, with the top-level categories as its chips
  where a category shows its subcategories, and a breadcrumb of one, so its heading sits where a
  category's does. It does not carry the main page's index with
  subcategory names, which with a dozen top-level groups is a screen of navigation before the
  first product. Its filters are a **list of their own** rather than the registry. The whole
  catalogue carries every attribute there is, and what is worth filtering across categories — a
  brand — is a short, deliberate choice, so nothing is offered until it is chosen. It is kept
  apart from the category lists rather than stored as a category with no category, because it is
  not an ancestor: under [FR-ATTR-11](requirements.md#fr-attr-11)'s inheritance every category
  without a list would otherwise have followed it. Search keeps the registry for now. It spans
  categories too, but moving it to this list would change what every search offers, and that is
  a separate decision. Product pages keep linking to their own category.
- **Chips under a selection**
  ([FR-ATTR-13](requirements.md#fr-attr-13), [FR-SEARCH-04](requirements.md#fr-search-04)
  amended) (2026-09-28). With per-category filter lists, a selection carried down a chip whole
  could filter the next listing by something its panel neither shows nor clears, so a chip
  carries only what its target offers, is counted under exactly that, and is greyed at zero —
  still a link, but unfiltered. The index and every category with subcategories now open grouped
  in the category tree's order rather than alphabetically across the whole scope, where
  neighbouring products had nothing to do with each other.
- **A product names its variants on its pictures**
  ([FR-CAT-11](requirements.md#fr-cat-11)/[12](requirements.md#fr-cat-12)/[13](requirements.md#fr-cat-13),
  [FR-CART-08](requirements.md#fr-cart-08) and
  [FR-ADM-10](requirements.md#fr-adm-10) amended, [ADR 0064](adr/0064-a-variant-is-a-name-on-a-picture.md))
  (2026-09-29). The cart-line note of iteration 7 lets a customer ask for a colour; nothing
  on the page said which picture showed which. A variant is a name a picture points to, not
  an article: the source system sells these goods as one, and a variant with its own stock or
  its own cart line would be a structure nothing outside fills and nothing outside can read
  back. It is display only and the shop's own under any ownership. A colour that runs out
  is marked unavailable rather than deleted, so its pictures come back without being uploaded
  again. How the variants are shown follows the size of the picture rather than the
  screen: a list beside the product page's gallery, a label over a card's picture, and a mark
  that opens the list where a picture is too small to be read — a row in the lines listing, a
  cart line, where the note is typed. A phone changes only the bubble into a dialog, as it
  already does for the note.
  Having a chosen variant fill in the note is the obvious next step, and it is cart logic,
  so it is left for later.
- **The conditions page states what checkout offers**
  ([FR-NAV-03](requirements.md#fr-nav-03) reworded, ADR 0027 and 0039 amended) (2026-09-30).
  Built as planned above, with one correction to the wording: the payment methods are not
  deployment configuration but the platform's own rule — a company pays by bank transfer, a
  private person in cash — and they stay that way. Which method a party may use is a
  question about invoicing, not a shop preference, so the page states the rule in checkout's
  words instead of reading a list. A deployment that already has a conditions body keeps it
  on upgrade; one that typed its zones or pickup points into it now shows them twice until
  someone trims the prose.
- **The admin grid finds what a product's content lacks**
  ([FR-ADM-20](requirements.md#fr-adm-20), [FR-ADM-05](requirements.md#fr-adm-05) amended)
  (2026-09-30). Once the source system owns names, prices and stock, what is left for the
  shop is the content the platform owns, and filling the catalog meant opening products one
  by one to find the gaps. It is a queue, not a control for every property. The gaps are
  words, in amber under the product's name. What a product carries is a row of glyphs
  beside them, and each glyph is shared with the storefront where one existed and with the
  editor section that sets it, so it is learnt once. Missing things are not drawn as
  coloured glyphs: colour cannot carry the meaning alone, three of the five gaps have no
  glyph anybody would recognise, and an empty thumbnail already says "no picture". The
  filter is a row of chips rather than a column select, because its questions are
  independent and several may hold at once. Category, stock and state keep their column
  selects, because each is one exclusive choice. Incomplete means the three things every
  product page shows: a picture, a description and an attribute. Packaging and box facts
  can be filtered on but never count, because a product sold by the piece rightly has
  neither.
- **A product is removed in steps**
  ([FR-ADM-21](requirements.md#fr-adm-21), [FR-ADM-01](requirements.md#fr-adm-01)/[02](requirements.md#fr-adm-02)/[06](requirements.md#fr-adm-06)/[10](requirements.md#fr-adm-10) amended)
  (2026-10-01). Some products the source system exports are not meant for the shop, and
  once the catalog was owned, nothing short of changing the export could hide them. The
  removal goes in steps for a person: unpublish, delete, delete permanently. A run's own
  sweep may still delete a live product, so a product that returns after a gap in an export
  goes back live. Each side undoes only its own deletion: a run never restores what an admin
  hid, which keeps the adapter free of a setting for it. That is told apart by `deletedBy`,
  which a run sets to empty. Deleting permanently is for mistakes, such as a test product
  or an item exported from an internal group. It is refused for anything ever ordered, and
  under ownership for anything the source still sends, which would only come back as new.
  An admin can open a hidden product's page, which shows beside its name why it is hidden.
  Deleting and restoring stay in the admin product list, never on a storefront page.
- **Deleted products are kept apart**
  ([FR-ADM-22](requirements.md#fr-adm-22), [FR-ADM-05](requirements.md#fr-adm-05)/[19](requirements.md#fr-adm-19)/[20](requirements.md#fr-adm-20) amended)
  (planned 2026-10-01). Deleted products still counted everywhere, so "how many lack a
  picture" or "products in this category" included things that are not in the catalog.
  Deleted is now an archive rather than a state among states. The list's state filter
  reads all, live, unpublished and deleted, where "all" means live plus unpublished, and
  choosing "deleted" is the archive view: no separate switch, and every other filter works
  inside it. A missing price leaves the states and becomes a gap beside a missing picture,
  description or attribute, and it counts toward incomplete. It only ever split
  "unpublished" in two, since an unpriced product cannot be published. Counts leave
  deleted products out, but an attribute rename still rewrites them, so a restored
  product carries the current name. A category with no live product beneath it is dimmed
  in the admin list, because the storefront already leaves it out. Beside each count the
  admin says how many of those products are unpublished, as a link to exactly them, and
  the edit-mode overlay under a category grid lists only its unpublished products.
- **A document can be held elsewhere**
  ([FR-DOC-05](requirements.md#fr-doc-05), [FR-DOC-01](requirements.md#fr-doc-01)/[03](requirements.md#fr-doc-03) amended)
  (2026-10-02). A certificate is often checked against a public register rather than
  read off a file, and some exist only as an entry there. A document now has a file, a
  link, or both; it is still one record with one set of dates and product links, so the
  expiry states and the work counts do not change. On the product page a link-only
  document opens the link, and one with both opens its file and names the link's site
  beside it. The migration only relaxes the file columns and adds the link, so it applies
  unattended. Whether a product _must_ carry such a document is not modelled: that is a
  rule about some goods in some markets, not about documents.
- **Iteration 16 is a compliance pass before going live**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09)/[10](requirements.md#nfr-legal-10)/[11](requirements.md#nfr-legal-11)/[12](requirements.md#nfr-legal-12),
  [NFR-LEGAL-02](requirements.md#nfr-legal-02) amended) (planned 2026-10-03). The first three
  were written down during iteration 15 and held back. The deployment that needs them now has a
  date. They are ordered by what a missing piece would cost the shop. Consent comes first,
  then the terms an order accepts, then the record of destroyed data, then the tax basis. The
  tax basis is the only one a shop could go live without, because its prices already include
  tax. The platform does not write the shop's legal texts. What it owes the shop is the
  mechanism and a plain account of what it processes, why and for how long, from which the
  shop's own texts are written and for which the shop answers.
- **Consent is recorded, and the prices state their tax basis**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09)/[10](requirements.md#nfr-legal-10)/[11](requirements.md#nfr-legal-11))
  (2026-09-30, made jurisdiction-neutral 2026-10-03). Some jurisdictions require consent to be
  its own document, given by an act of the person's own, and require the shop to be able to
  prove it. Others let the same processing rest on the contract or on the shop's legitimate
  interest and expect no box at all. The platform therefore offers consent without
  presuming it. There are two purposes, contact and account, each with its own versioned text
  that includes the box wording. A deployment that publishes no text asks for nothing. The
  account consent is given on registration or on the first password an invited holder
  chooses. Checkout asks for none, because an order is processed to fulfil a contract. The
  record keeps the text's version, outlives the account for a retention period the
  deployment sets, and records a withdrawal, because that record is the shop's evidence.
  Accepting the terms of sale with an order is a different act: it is part of the
  contract, not consent to processing data, so it is a line beside the submit button and
  not a box. The terms include returns and claims.
  The order records which version it accepted. The confirmation names that version, and
  carries it as a document where a jurisdiction wants the terms kept by the customer, since
  a link to a page that can change does not count as kept. The order summary can carry a
  return notice for the paperwork. The tax basis is a statement and not a calculation,
  because the billing documents are the shop's and state the figure themselves. It reads
  tax included, tax added on the invoice or no tax charged, so a business-only shop can quote
  net prices and a consumer shop cannot. Goods taxed at a reduced rate carry a rate of their
  own, owned like the price and synced with it. The deployment's rate is only the default.
  Each order records the basis and every line's rate, since either can change while orders
  are still open ([ADR 0065](adr/0065-state-the-tax-basis-never-the-tax.md)).
- **A page keeps its versions**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09), [FR-ADM-03](requirements.md#fr-adm-03))
  (2026-10-04). A consent record and an accepted order each have to point at the text
  as it stood, so every save of a page now adds a version, and nothing overwrites one.
  The two consent texts are pages in the fixed set. Each carries its box wording, so
  the wording is versioned with the text it belongs to. Three details were settled
  along the way. An account's record keeps the email address after the account is
  deleted, because a record that names nobody proves nothing. An inquiry can be
  traced by phone number, since the contact form accepts one without an email
  address. A contact consent's retention runs from when it was given, because nobody
  withdraws it.
- **A form posts the consent version it showed**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09)) (2026-10-05). The server records the
  version the person read, not the one current when the request lands. If the text
  changed in between, the form is refused, reloads the wording and asks again. A
  purpose whose page is published but was never written refuses its form, because
  sending it without the consent is the one outcome the shop cannot defend. The
  first-password page asks only an invited customer who has not consented yet, so an
  approved registrant is not asked twice. Staff are not asked, since theirs is not a
  customer account. The box's own words link the consent text, marked with brackets
  in the wording an admin writes, and the privacy policy is a line beside the box
  rather than part of what is ticked: it is information the shop owes on every form
  that takes details, checkout included, whether or not consent is asked. The
  network address is not recorded. Nothing requires it, and it would be one more
  piece of personal data to keep and explain. Legal pages show the date their text
  last changed, but not the version number, which counts typo fixes too.
- **The seller is named on every page**
  ([NFR-LEGAL-02](requirements.md#nfr-legal-02) amended) (2026-10-03). Some jurisdictions
  want the seller identifiable on the site itself, not one link away on a seller page. The
  footer therefore carries a line from configuration: legal name, registration number and a
  way to reach the seller. It is chrome, so it is configuration rather than page content,
  on the same argument as the footer's other links.
- **An admin can find a person's consents**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09), [FR-AUTH-11](requirements.md#fr-auth-11) corrected)
  (2026-10-06). A request about a person's data reaches the shop by letter, email or phone as often as
  through the account, so the records are found by account, email address or phone number.
  Searching by address also finds the account that uses it now, since a record keeps the
  address it was given with. Answering such a request, or an inspection, is the operator's,
  so the records are an admin's alone, as the consent texts already were. Nothing changes a
  record, and the database refuses to. A record therefore names its account by id without
  a reference that a removed account would have to clear. Declining a registration withdraws
  the consent which FR-AUTH-11 had described as switching it off.
- **An admin can delete an account on request**
  ([FR-ADM-23](requirements.md#fr-adm-23)) (2026-10-06).
  Withdrawing the account consent means deleting the account, and the person
  may ask for that without being able to sign in. So an admin can delete an account
  on their request, through the same anonymization as the holder's own, and a withdrawal
  is entered by hand only for an inquiry's consent. The earlier draft named clearing an
  account withdrawn by an owning system as a destruction. No such clearing exists: an
  owning system can only switch an account off.
- **Consent is switched on, not published**
  ([NFR-LEGAL-09](requirements.md#nfr-legal-09)) (2026-10-06). A purpose used to be asked
  when its text was in the list of published pages, which an operator reading the config
  could not have guessed, and which put the consent texts beside the footer's links. Each
  purpose now has a switch of its own, both stated in every deployment, and its text is
  read under the form that asks for it. The demo leaves both off: a shop in the EU
  normally rests its contact form and its accounts on the contract or its legitimate
  interest, and asking for a consent it does not rely on would promise the person a
  withdrawal that cannot stop the processing.
- **Destroying personal data leaves a record**
  ([NFR-LEGAL-12](requirements.md#nfr-legal-12)) (2026-10-06). A jurisdiction can require
  the shop to prove a destruction, with a statement backed by an extract from the system's
  own log. The platform destroys personal data in three places: deleting an account,
  declining a registration, and ending a consent record's retention.
  Each writes its record in the same transaction, so the extract exists even if nobody
  thinks of it at the time. The record names the account by its id, not by the data that
  was destroyed. It is written in every deployment, since it costs nothing and serves as
  evidence anywhere. The signed statement remains the shop's paperwork, and the extract is
  a query the operator runs: such requests are rare, and no jurisdiction asks for a screen.
  A stored customer sync run now drops what it carried and changed after a day, so a
  deleted account's details do not outlive it in a run.
- **The terms of sale are a page of their own**
  ([NFR-LEGAL-10](requirements.md#nfr-legal-10), [NFR-LEGAL-04](requirements.md#nfr-legal-04),
  [FR-NAV-03](requirements.md#fr-nav-03)) (2026-10-06). The conditions page was to be the
  terms an order accepts, but most of what it states is drawn live from configuration, so a
  version of its prose is not a record of what it said. The terms are now a separate page of
  prose, and the order records which version it accepted. An old version is not published
  at a link of its own: one jurisdiction only needs the shop to know which version applied,
  and the other wants the terms on a medium the customer keeps, which a link is not. The
  confirmation therefore names the version's date and, where a deployment switches it on,
  carries the text as a document. A separate withdrawal notice is published only where a
  jurisdiction prescribes one; elsewhere the return procedure belongs to the terms.
- **What the platform holds is written down**
  ([NFR-LEGAL-13](requirements.md#nfr-legal-13)) (2026-10-07). A shop writes its privacy
  policy, and any filing its jurisdiction asks of a controller, from a plain account of what
  the platform processes. Until now that account lived in comments across the schema, the
  compose files and the proxy's flags. It is now one page, `docs/personal-data.md`, kept
  current like the lifecycle documents. It covers the copies outside the database too:
  logs, backups, mail and the visitor's browser. Those copies decide when a deletion is
  really complete, and a database backup keeps a deleted person for up to six months by
  default. The page also showed a gap: a guest's order details have no end.
- **An order's personal details end**
  ([NFR-LEGAL-14](requirements.md#nfr-legal-14), [NFR-LEGAL-12](requirements.md#nfr-legal-12)
  amended) (2026-10-07). Writing down what the platform holds showed that an order kept its
  contact, invoicing and delivery details for good, and a guest had no way to have them
  removed. Both jurisdictions want personal data gone once its purpose is served, and an
  order's purpose here ends with fulfilment and the claims that can follow it, because the
  shop's books are kept elsewhere. A finished order now loses its personal details after a
  period the deployment sets, through the same scrub as an account deletion. An admin can
  do the same for a guest order on the guest's request. Account holders' orders are swept
  too, since an open account is no reason to keep a delivery address from years ago.
- **Iteration 17 is a maintainability and demo pass** (planned 2026-10-14). The shop the
  platform was built for goes live on v1.14.0, and nothing on the platform side is due for it.
  The iteration turns to what the requirements do not cover: the code and configuration a
  maintainer works in, and how much of the platform the public demo shows. It adds no
  requirements, so it may ship as several releases. The first one restructures the deployment
  text and goes out before the shop goes live, so the shop's own text is migrated once. Text
  for the same thing, read by the same person, gets one key, even where the admin and the
  storefront today name it separately. Pages, form fields and lists share fixed shapes, and an
  admin page may carry an introduction. Counting texts are worded so the number needs no
  grammatical agreement, and the order summary document's text is separated from the mail
  text. Then the styling moves into a UI library of its own. The demo becomes two shops built
  from the same image: the existing one, in German, and a second one in English, in another
  EU country, whose catalog is owned by a simulated source system. Last come documents that
  describe the platform as it stands: what it does, what it deliberately does not, and how it
  compares with the alternatives. Which EU-facing compliance topics a demo should carry is
  still to be decided.
- **The deployment's text and configuration are restructured** (v1.14.1, 2026-10-18). The
  text moved into `config/texts/`, with names the storefront, the admin and the mails share
  in one file of its own, and the settings only the API reads left `deployment.json` for
  `api.json`, so they no longer reach every visitor. Keys are grouped by screen, and a text
  only a screen reader hears says so in its name. One `locale` now sets the language every
  page, mail and document declares and the formats they use, and the shop's tagline and its
  map provider are settings the texts refer to rather than repeat. A release that moves keys
  or files ships a map, and `tools/migrate-config.mjs` applies it to a deployment's own
  files.
- **A deployment names the customers it sells to** (planned 2026-10-22,
  [FR-AUTH-13](requirements.md#fr-auth-13)). The English demo shop sells to companies only, which
  no setting could express: registration and the staff editor always offered a private person,
  and an order could be invoiced to one. `customerTypes` lists the kinds a shop takes, and is
  written out in every deployment rather than defaulted, so the 1.15.0 map adds both kinds to an
  existing one. The rule is held wherever an account or an order is written, the customer
  exchange included. It is new scope, so the release that carries it is a minor.
- **A deployment can put a notice above every page** (planned 2026-10-23,
  [FR-NAV-08](requirements.md#fr-nav-08)). The two demo shops have to say they are demonstrations, on
  every page and in every mail they send, and a real shop has the same need when it closes over
  the holidays. The notice is a sentence and an optional link in `deployment.json` rather than a
  text key, because most deployments set none and a text file has no optional keys. It is
  configuration rather than an admin setting for now; a shop that wants to post its own notices
  would move it to the database, as maintenance mode is.
- **The English demo shop's back office is simulated** (v1.15.1, 2026-10-23,
  [ADR 0068](adr/0068-simulate-the-demo-back-office-through-the-machine-api.md)). Without
  something on the other end, the three exchanges were only documentation. A small app owns the
  shop's catalog, customers and orders and drives them through the machine API alone: stock
  nightly, registrations and orders hourly in working hours, with a page behind the reviewer
  login that shows what it did and runs its cycle on request. It keeps no state, so it needs no
  reset of its own; the shop is reset when a release changes what it loads. It is demo tooling,
  not new scope, so the release that carries it is a patch.
- **The product list asks both ways** (planned 2026-11-05,
  [FR-ADM-20](requirements.md#fr-adm-20) and [FR-ADM-05](requirements.md#fr-adm-05) amended).
  The content filter asked half of each question: the gaps only as missing, the features
  only as present, so "without documents" could not be asked. Each of the twelve now takes
  any, has or lacks. Two rows of chips above every page of the list was room the rows needed,
  so the questions move into a panel opened from the thumbnail column's empty heading, which
  carries how many are asked. What is asked stays in view as removable chips, the one thing a
  hidden panel would otherwise cost. "Incomplete" is no longer a question of its own: it was
  the one that meant any of four rather than all, and each row already names what keeps it
  incomplete. The query drops it, and a page given an old link to it shows the list without
  that narrowing rather than failing. It is new scope, so the release that carries it is a
  minor.
- **The code is cut by audience and area** (v1.16.0, 2026-11-06,
  [ADR 0069](adr/0069-split-web-texts-and-contracts-by-audience.md) to
  [ADR 0073](adr/0073-cut-the-code-by-area-and-audience.md)). Two shops on one image made
  the cost of the code's shape plain: a change to one screen reached into folders named by
  layer, and the texts and contracts every page loaded were one block each. The API, the
  shared contracts and the web app now share one layout, audience first and area second,
  and lint holds the edges between them. The styling became a UI library apart from the app,
  forms moved to Signal Forms, and views were kept apart from what loads their data. The
  deployment's text files are named by their reader. Nothing a shop or a customer sees
  changes because of it.
- **A form takes input only once it works** (planned 2026-11-06,
  [NFR-SEO-05](requirements.md#nfr-seo-05)). A page rendered on the server shows its forms
  before the browser can handle them, and what a visitor typed in that moment was lost
  without a word. Every such form now refuses input until it can act on it. It looks the
  same meanwhile, because on most connections the wait is too short to notice.
- **An order reference follows a format the deployment writes** (2026-11-06,
  [ADR 0038](adr/0038-browser-held-cart-and-order-snapshots.md)). The reference was a prefix,
  a date and four digits, in a fixed shape. A shop moving from another system wants its own
  shape, so `ordering.orderReference.format` now states it, such as `CK{date}-####`: the date
  once, at least four random digits. The 1.16.0 map writes the old shape out for an existing
  deployment, and stored references never change.
- **The refactor's loose ends are tied** (v1.16.1, 2026-12-10,
  [ADR 0074](adr/0074-anchor-actor-references-on-a-platform-identity.md)). Cutting the code
  by area left a list of findings it had set aside, and this release works through them
  before the accessibility pass. Who changed a row now references a platform identity rather
  than an account, which removes the one edge in the area graph that pointed the wrong way.
  Every date the shop shows or checks is the shop's own calendar day, and a preferred date no
  longer on offer is refused however the order is sent. A re-sent invitation no longer tells
  an account that staff or a sync created that its registration was approved, and a catalog
  upload replaces one still waiting, as the customer import already did. It adds no scope, so
  it is a patch.
- **Iteration 18 is what the live shop asked for next** (planned 2026-12-10). With the
  refactor behind it, the roadmap returns to features, each small, and all of them new scope
  with only additive schema changes, so they ship together as one minor. The order follows what
  is exposed today: the shop's certificates are public until the first slice ships.
- **A document can be kept for signed-in visitors** (planned 2026-12-10,
  [FR-DOC-06](requirements.md#fr-doc-06)). A shop selling to the trade wants its certificates
  seen, not handed to anyone who passes. A document's file and its link are each kept or open, and a
  guest sees only the open parts, with nothing to say that more exists. Hiding the entry would not
  be enough, because a file's address is public and permanent today: a kept file moves out of the
  public file server and is served by the API to a signed-in visitor, so the address it had stops
  working. That revisits the decision that documents are served as stored, by the file server.
- **A deployment sets the featured row's share** (planned 2026-12-10,
  [FR-CAT-09](requirements.md#fr-cat-09) amended). Featured products took every place they
  could, so five marked products made the row the same five every time. A deployment now sets how
  many places they take, all five by default, so an existing shop sees no change.
- **The header names more ways to reach the shop** (planned 2026-12-10,
  [FR-NAV-05](requirements.md#fr-nav-05) amended). A shop reached by messenger wants that next
  to its phone number. The phone and the email become entries of one list beside any other
  link: an address (`tel:`, `mailto:` or `https:`), its words and a mark. A mark is a glyph the
  platform offers or a picture from the deployment's assets, painted in the site's colours as
  the footer's links elsewhere are. The 1.17.0 map turns an existing phone and email into the
  first two entries.
- **The footer sorts what it carries** (planned 2026-12-11,
  [FR-NAV-09](requirements.md#fr-nav-09), [FR-NAV-05](requirements.md#fr-nav-05)/[07](requirements.md#fr-nav-07)
  and [NFR-LEGAL-02](requirements.md#nfr-legal-02) amended). The footer grew one item at a time,
  each placed where it fitted: the seller line with a phone and a mail, the legal links, the
  contact form's button, the marks elsewhere. It now groups them by purpose under headings: who
  sells, the legal pages, the ways to reach the shop, the places elsewhere. The footer lists every
  way to reach the shop and the header those not kept out of it, so an entry too long for the
  header still has a place. The seller's own contact list goes: one list answers how to reach the
  shop, for the header, the footer and the structured data alike, and the 1.17.0 map drops it. A
  mark that spells its service's name can show without the words beside it.
- **A company can send a document about itself** (planned 2026-12-10,
  [FR-AUTH-14](requirements.md#fr-auth-14), [FR-CART-12](requirements.md#fr-cart-12),
  [NFR-SEC-11](requirements.md#nfr-sec-11)). Staff judge a registration, or an order for a
  company they do not know, by more than a name and a number. A registration, and an order
  invoiced to a company other than the account's own, may carry one PDF or picture. It is kept
  privately, mailed to staff only, and removed with the personal data it belongs to. The platform
  rebuilds every such file rather than trusting it: a picture is encoded again, and a PDF is
  copied page by page without its scripts. Word files are left out, as converting them would need
  an office suite beside the shop. The file is sent the moment it is picked, so a refusal is
  told beside the field. Once sent, the customer can open it but not change it, like the other
  details the account was approved on; staff replace or remove it on the customer's word.
- **Shared links and search results show more** (planned 2026-12-10,
  [NFR-SEO-06](requirements.md#nfr-seo-06)/[07](requirements.md#nfr-seo-07)/[08](requirements.md#nfr-seo-08)).
  A page carried a title and a description only, so a link pasted into a messenger showed a
  bare address. Pages now give a preview, describe their product, offer, path and business as
  structured data, and announce changed addresses through IndexNow where the deployment is
  indexable. IndexNow reaches the search engines that share it, not Google, which reads the
  sitemap as before.
- **The shop's statistics are counted, not tracked** (planned 2026-12-10,
  [FR-ADM-24](requirements.md#fr-adm-24), [NFR-LEGAL-15](requirements.md#nfr-legal-15)). The
  owner wants to know where visitors come from and what they look for, which so far only the
  search log and outside services knew. A page reports its arrival to the shop, which adds it to
  a day's total: nothing is stored on the device and nobody is identified, so no consent is
  needed and no third party is involved. One admin page brings together the shop's own counts
  of orders, registrations and inquiries, the most viewed products beside how often they are
  ordered, arrivals by channel, and searches with and without results, in three views over one
  period. It is drawn in the application's own charts, since one kind of chart needs no library.
- **What the live shop showed after 1.17.0** (v1.18.0, planned 2026-12-13,
  [NFR-SEO-06](requirements.md#nfr-seo-06), [FR-ADM-03](requirements.md#fr-adm-03),
  [FR-ADM-24](requirements.md#fr-adm-24) and [NFR-LEGAL-15](requirements.md#nfr-legal-15)
  amended). Search tools flagged pages without a description, and a page nobody had written yet
  answered with a 503, which tells a crawler to come back rather than to give up. Every page
  now describes itself: a category by what it holds, a page with nothing of its own by the
  shop's tagline. An unwritten page shows what is configured under it, or is not found. A
  crawler that runs the page's script is no longer counted as a visit. A campaign tag tells two
  advertisements at one provider apart, the most viewed products and categories link to their
  pages, the footer's columns take their width from what they hold, and a `www.` address leads
  to the shop. The shop is now checked in Firefox and in Safari's engine as well as Chrome
  ([NFR-SEO-09](requirements.md#nfr-seo-09)), which found a grid that cleared the wrong cell and
  columns sized too narrow in Firefox, and a quantity field that took typing before the page could
  keep it. The shop now meets WCAG 2.2 AA
  ([NFR-SEO-10](requirements.md#nfr-seo-10)): every control is reached and worked from the
  keyboard, a set of like controls is one stop with the arrow keys inside it, lists reorder
  without dragging, and one focus ring shows on every ground. New scope with new texts, so a
  minor release.
- **Room for more pictures** (v1.18.1, 2026-12-27). A product can have 60 pictures and 30
  variants instead of 20 of each. The picture gallery now says when it is full, where saving used
  to fail without a reason. Two new texts and no new scope, so a patch release.

## Explicitly out of scope for now

- UI localization / i18n, plural rules included — each deployment is single-locale and words a
  count so the number needs no agreement; revisit only if a deployment ever needs a second language
- Automated delivery/courier API integration
- Live/automatic sync from the legacy source system — in scope: the catalog direction as
  iteration 12 ([FR-ADM-07](requirements.md#fr-adm-07)), the customer direction as iteration 13 ([FR-ADM-11](requirements.md#fr-adm-11)) and the order
  direction as iteration 14 ([FR-ADM-08](requirements.md#fr-adm-08)). What stays out is
  any direction in which the platform writes catalog content back into the source system: the
  ownership split runs the other way (see the iteration-12 notes), and the exchange protocol
  offers no such message in any case
