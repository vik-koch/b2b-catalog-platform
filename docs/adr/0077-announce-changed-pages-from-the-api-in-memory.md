# 0077 — Announce changed pages from the API, gathered in memory

**Status:** accepted · **Date:** 2026-12-11

## Context

An indexable shop tells search engines which addresses changed, so a product is crawled again
without waiting for the sitemap (NFR-SEO-08). IndexNow is the protocol a number of engines share:
one POST names up to 10,000 addresses on one host, and the engine checks a key file served at
that host's root before it trusts the notice. Google does not take part and keeps reading the
sitemap.

The API knows when a product or category changes; the web tier serves the site's root. Changes
come by hand, one at a time, and from a catalog exchange, a thousand at once.

Alternatives considered: a queue table with a sweep, which survives a restart; a notice per
change, sent from the request; deriving the key from a secret the stack already has, or keeping a
generated one in the settings row for the web tier to fetch; and announcing from the web tier,
which would have to learn of changes from the API.

## Decision

- **The API announces, in memory.** A platform service gathers root-relative paths and sends
  them in one notice a minute, and once more on shutdown. A path is sent once however often it
  changed. A failed send keeps its paths for the next round; a notice the engine refuses outright
  (400, 403, 422) is dropped with a warning.
- **After the commit, and only pages a visitor could see.** A published product's save, its
  publication or withdrawal, a category's edit or deletion, and a catalog run's updates,
  deletions and restorations of published products. A rename announces the old slug and the new.
  Drafts, new products (which wait unpublished) and new categories (empty) are left out.
- **Pages, not their parts.** A document, an attribute's renaming or a switch of the default
  price list changes many pages without changing their rows. Those are left to the sitemap.
- **One key in the environment, read by both tiers.** `INDEXNOW_KEY` is optional. The web tier
  serves it at `/<key>.txt`, and the API sends notices only when it is set and
  `SEO_INDEXABLE=true`, which the API now reads as well.

## Rationale

**A lost minute costs nothing the sitemap does not repair.** The notice only hurries a crawl. A
table would add a migration and a sweep to save at most a minute of notices on a restart.

**One notice a minute matches what an exchange does.** Sending per change would make a thousand
requests for one run, which the engines throttle and the protocol asks to avoid.

**The key is public by design, but it should not be guessable.** It proves a notice comes from
someone who controls the site. A key derived from the host name would let anyone send notices in
the shop's name, and the engines judge a site by the notices it sends. Keeping a generated key in
the database would make the web tier ask the API for it on a crawler's request. One variable in
both services is one line in the stack's `.env`.

**Only the API knows when a row changed.** Announcing from the web tier would need the API to
tell it, which is the same call made twice.

## Consequences

- (+) An exchange that touches a thousand products makes one request.
- (+) A shop that sets nothing announces nothing, as do dev and the demo stacks.
- (−) A restart may lose up to a minute of notices, which the sitemap covers.
- (−) A change to a page's surroundings (a document, a price list switch) is not announced.
- (−) Notices are sent during maintenance, when the pages answer 503; the engines retry later.
