# 0075 — Serve a document kept for signed-in visitors through the API

**Status:** accepted · **Date:** 2026-12-10

Amends ADR 0048, which serves every document file publicly.

## Context

A shop selling to the trade wants its certificates seen by its customers and not handed to
anyone who passes (FR-DOC-06). A document's file and its link can each be kept for signed-in
visitors. Leaving a kept entry off the product page is not enough: ADR 0048 serves every file from
nginx at `/documents/<hash>.<ext>`, public and cached immutably, so an address a crawler or a
customer already has keeps working whatever the page shows.

Alternatives considered: letting nginx ask the API about every document request
(`auth_request`), which keeps the files and their addresses where they are; and keeping a kept
file in the private store by a random key, as order documents are (ADR 0052).

## Decision

- **Two flags on the document**, `fileKept` and `linkKept`. The API leaves out of a guest's
  product page what a guest may not have, and no mark says it did. A document with no open part
  is not listed to a guest.
- **A kept file lives beside the private store**, at `private/documents/<hash>.<ext>`, under the
  same content-hash name it has in the public directory. nginx serves nothing under `private/`.
- **The flag says where the bytes are**, and every save puts them there. Saving a kept document
  copies its file into the private directory. It then deletes the public copy, unless an open
  document has the same bytes. Opening it again does the same the other way round. `fileUrl` keeps
  the public form of the name, so the upload, the admin form and the prune sweep read one column
  as before.
- **Each boot does the same for every document.** A flag set in the database, a restored backup
  or a save that failed halfway moves no bytes, and the next start puts them right.
- **The API serves a kept file** at `/api/documents/<hash>.<ext>` to any session, staff included,
  with `Cache-Control: private, no-store`, `X-Robots-Tag: noindex` and an inline disposition. A
  guest gets 401. A name no kept document holds gets 404, whatever the private directory holds.
- **The sweep covers both directories.** The public one keeps every document's file, kept ones
  too, since until a save or a boot moves it the public copy can be the only one. Only those two
  take a public copy away, and only once the kept copy exists. The private one keeps what kept
  documents name.

## Rationale

**The address has to stop answering, not just disappear from the page.** Deleting the public copy
when a document is kept does that at once, for every copy of the link. Waiting for the sweep would
leave it open for up to two days. The only case where the public copy stays is when an open
document has the same bytes. Then the bytes are public through that document anyway, and the
admin list shows it.

**`auth_request` would put the API on the path of every file.** Each certificate a guest opens
would cost an API round trip. The media server would also stop working whenever the API restarts,
and the public files' caching would depend on an answer from the API. Only a few documents are
kept, and the cost should fall on those.

**A random key would give up what ADR 0048 relies on.** With content-hash names, identical
uploads share one file, a replaced file goes with the sweep, and the column the upload hands back
is the row's identity. Order documents use random keys because each is deleted with personal
data. A certificate is not personal data, so it keeps the hashed name, and the private directory
keeps it out of nginx's reach.

## Consequences

- (+) Open documents work exactly as before: nginx, immutable caching, the same addresses.
- (+) Backups and restores cover kept files unchanged, as they are on the same volume.
- (−) A save that keeps or opens a file now moves bytes, so it can fail halfway. The flag is
  written only after the copy, so the worst case is a public copy left behind until the next
  boot.
- (−) A browser that cached a file before it was kept keeps its own copy. Nothing on the server
  can take that back.
- (−) A kept file is read through the API process, which costs more than a file from nginx. That
  is acceptable for files opened by signed-in customers, but would not be for the open catalog.
