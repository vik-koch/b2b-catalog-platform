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
office suite.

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

## Rationale

**A scan recognises what is known; a rebuild removes what is not needed.** A signature database
misses the new file, and it is one more container with its own updates on a single VM. Copying
pages leaves the active parts behind without having to recognise them.

**Pictures of pages would be safer and worse.** Rasterising makes fonts and content streams
harmless to a faulty viewer, which the copy does not. It also needs a renderer such as Ghostscript
or pdfium beside the shop, makes text unselectable and files larger, and staff often copy a
company's details from the document. The copy stops at what the PDF format can do on its own;
what remains is the risk of any PDF a viewer opens.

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
