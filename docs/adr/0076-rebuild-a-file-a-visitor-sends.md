# 0076 — Rebuild a file a visitor sends, never pass it on

**Status:** accepted · **Date:** 2026-12-10

## Context

A company registering, or ordering for a company the shop does not know, may send one document
about itself (FR-AUTH-14, FR-CART-12). Unlike every other upload, it comes from someone the shop
has not met, and it lands in a staff inbox as an attachment. A file passed on as received is
whatever its sender chose: a PDF with scripts or a launch action, an embedded executable, a
picture whose metadata names a place.

Alternatives considered: passing the file on after a virus scan (a ClamAV container beside the
shop); turning every PDF page into a picture; and accepting Word files by converting them with an
office suite. For how the file reaches the form: sending it inside the registration or order
request, as multipart through the oRPC contract.

## Decision

- **Three types, read from the content:** PDF, JPEG and PNG. A file's name and declared type are
  never asked. Anything else is refused with a reason the form can show.
- **A picture is decoded and encoded again** with sharp, in its own format, turned by its EXIF
  orientation and stripped of the rest. One claiming more pixels than an A4 scan at 600 dpi is
  refused from its header, before it is decoded.
- **A PDF is copied page by page** with pdf-lib into a new document. Each page keeps only what
  draws it: contents, resources, boxes, rotation. Annotations go, which takes links, form widgets
  and file attachments with them. The new catalogue is the platform's, so open actions, scripts,
  embedded files and the form are never reached. An encrypted PDF is refused, as its pages cannot
  be copied, and so is one pdf-lib cannot read.
- **Only the rebuilt bytes are kept and mailed.** The received bytes never reach the store.
- **Staged first, claimed by the form.** The file is posted on its own the moment it is picked,
  to a route open without a session and throttled like the public forms. It is rebuilt and kept
  under `private/`, and the browser gets a token. The registration or the order sends the token,
  and the claim runs in the same transaction as the row it belongs to. A token unknown, already
  claimed or older than a day is one refusal, and the form asks for the file again. The
  retention sweep deletes a file nobody claimed.
- **Changed by staff only, once sent.** The customer opens their document but neither replaces
  nor removes it, as with the other details the account was approved on. Staff do both on the
  customer's word, through the same rebuild.

## Rationale

**A scan recognises what is known; a rebuild removes what is not needed.** A signature database
misses the new file, and it is one more container with its own updates on a single VM. Copying
pages leaves the active parts behind without having to recognise them.

**Pictures of pages would be safer and worse.** Rasterising makes fonts and content streams
harmless to a faulty viewer, which the copy does not. It also needs a renderer such as Ghostscript
or pdfium beside the shop, makes text unselectable and files larger, and staff often copy a
company's details from the document. The copy stops at what the PDF format can do on its own;
what remains is the risk of any PDF a viewer opens.

**Staging keeps the forms as they are and the refusal where the file is.** The registration and
the order stay one JSON contract each. A refused file is told beside the field the moment it is
picked, not after the whole form comes back. A multipart contract would have been one request with
nothing to clean up, but oRPC reads a multipart body with no size limit, so the API would need its
own cap in front of it, and the refusal would arrive only on submit.

**A newer document is the shop's to take in.** The file serves the decision staff make once, at
registration or at a first order. Replaced silently by the customer, it would change under staff
without anyone being told; a mail for every replacement would be one more message for a fact staff
rarely need.

**Word files would need an office suite.** LibreOffice in a container is hundreds of megabytes and
a large attack surface of its own, to save a visitor one "export as PDF". A company profile is
nearly always at hand as a PDF or a scan.

## Consequences

- (+) Staff receive files with no scripts, actions, attachments or metadata, without a scanner to
  keep current.
- (+) Text stays selectable, and a rebuilt PDF is about the size of the original.
- (−) A PDF that relies on its form or its links loses them. Staff get the drawn page.
- (−) A PDF protected by an owner password alone, which opens without asking, is refused all the
  same.
- (−) A malformed font or content stream still reaches the viewer. Keeping viewers patched stays
  the staff's side of the bargain.
- (−) A file picked and abandoned stays on the volume for up to two days: a day to be claimed,
  and up to a day more until the daily sweep.
- (−) A route open without a session takes files. The throttle, the size cap and the claim
  deadline bound what that costs.
