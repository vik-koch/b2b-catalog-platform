import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import sharp from 'sharp';

import {
  VISITOR_FILE_MAX_PIXELS,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
  VisitorFileMime,
  VisitorFileRefusal,
} from '@b2b-catalog-platform/shared/platform';

/** A copy the platform made of what a visitor sent (NFR-SEC-11). */
export interface RebuiltFile {
  readonly bytes: Buffer;
  readonly mime: VisitorFileMime;
  readonly ext: 'pdf' | 'jpg' | 'png';
}

export class VisitorFileRefused extends Error {
  constructor(readonly reason: VisitorFileRefusal) {
    super(`Visitor file refused: ${reason}`);
  }
}

const PDF_MAGIC = Buffer.from('%PDF-');

const PICTURE_MAGIC: readonly (readonly ['jpeg' | 'png', Buffer])[] = [
  ['jpeg', Buffer.from([0xff, 0xd8, 0xff])],
  ['png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
];

/**
 * What a page needs to be drawn, and nothing else. Annotations go: links,
 * form widgets and file attachments are all annotations, and each can carry
 * an action. Dropped before the copy, so nothing they reference comes along.
 */
const PAGE_KEYS = new Set(
  [
    'Type',
    'Parent',
    'Resources',
    'Contents',
    'MediaBox',
    'CropBox',
    'BleedBox',
    'TrimBox',
    'ArtBox',
    'Rotate',
    'UserUnit',
    'Group',
  ].map((key) => PDFName.of(key)),
);

/**
 * The bytes staff may receive in place of `bytes`, or `VisitorFileRefused`.
 * The type is read from the content; the name and the declared type are
 * never asked.
 */
export async function rebuildVisitorFile(bytes: Buffer): Promise<RebuiltFile> {
  if (bytes.length > VISITOR_FILE_MAX_UPLOAD_BYTES) {
    throw new VisitorFileRefused('file-too-large');
  }
  if (bytes.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    return {
      bytes: await rebuildPdf(bytes),
      mime: 'application/pdf',
      ext: 'pdf',
    };
  }
  return rebuildPicture(bytes);
}

async function rebuildPicture(bytes: Buffer): Promise<RebuiltFile> {
  // By signature first, so a broken JPEG is refused as broken, not as a type.
  const format = PICTURE_MAGIC.find(([, magic]) =>
    bytes.subarray(0, magic.length).equals(magic),
  )?.[0];
  if (!format) throw new VisitorFileRefused('file-type-not-accepted');

  let meta: sharp.Metadata;
  try {
    // The header only: nothing is decoded before the size is known.
    meta = await sharp(bytes).metadata();
  } catch {
    throw new VisitorFileRefused('file-unreadable');
  }
  if (meta.format !== format) {
    throw new VisitorFileRefused('file-unreadable');
  }
  if ((meta.width ?? 0) * (meta.height ?? 0) > VISITOR_FILE_MAX_PIXELS) {
    throw new VisitorFileRefused('picture-too-large');
  }

  // A fresh encode keeps no metadata unless asked; the rotation applies the
  // orientation the dropped EXIF would have given.
  const image = sharp(bytes, {
    limitInputPixels: VISITOR_FILE_MAX_PIXELS,
  }).rotate();
  try {
    return format === 'jpeg'
      ? {
          bytes: await image.jpeg({ quality: 90 }).toBuffer(),
          mime: 'image/jpeg',
          ext: 'jpg',
        }
      : { bytes: await image.png().toBuffer(), mime: 'image/png', ext: 'png' };
  } catch {
    throw new VisitorFileRefused('file-unreadable');
  }
}

/**
 * A new document holding copies of the pages. Its catalogue is the
 * platform's own, so whatever hung off the original's (an open action,
 * scripts, embedded files, the form) is never reached.
 */
async function rebuildPdf(bytes: Buffer): Promise<Buffer> {
  let source: PDFDocument;
  try {
    // Asked rather than caught: pdf-lib's own error class is lost in its
    // ES5 build, so its refusal reads as any other.
    source = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    throw new VisitorFileRefused('file-unreadable');
  }
  // Encrypted content streams cannot be copied, whichever password set it.
  if (source.isEncrypted) throw new VisitorFileRefused('pdf-locked');

  try {
    const pages = source.getPages();
    if (pages.length === 0) throw new VisitorFileRefused('file-unreadable');
    for (const page of pages) keepDrawingOnly(page.node);

    const target = await PDFDocument.create({ updateMetadata: false });
    const copies = await target.copyPages(
      source,
      pages.map((_, i) => i),
    );
    for (const copy of copies) target.addPage(copy);
    return Buffer.from(await target.save());
  } catch (error) {
    if (error instanceof VisitorFileRefused) throw error;
    throw new VisitorFileRefused('file-unreadable');
  }
}

function keepDrawingOnly(page: PDFDict): void {
  for (const key of page.keys()) {
    if (!PAGE_KEYS.has(key)) page.delete(key);
  }
}
