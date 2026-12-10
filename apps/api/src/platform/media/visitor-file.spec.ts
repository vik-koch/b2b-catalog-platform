import { inflateSync } from 'node:zlib';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFString,
  StandardFonts,
} from 'pdf-lib';
import sharp from 'sharp';

import { VISITOR_FILE_MAX_UPLOAD_BYTES } from '@b2b-catalog-platform/shared/platform';

import { rebuildVisitorFile, VisitorFileRefused } from './visitor-file';

const ALLOWED_PAGE_KEYS = [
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
];

/** A one-page PDF carrying everything the rebuild must leave behind. */
async function hostilePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  page.drawText('Kontor GmbH', {
    font: await doc.embedFont(StandardFonts.Helvetica),
    x: 50,
    y: 780,
  });
  const ctx = doc.context;
  doc.catalog.set(
    PDFName.of('OpenAction'),
    ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert(1)') }),
  );
  page.node.set(
    PDFName.of('AA'),
    ctx.obj({ O: { S: 'JavaScript', JS: PDFString.of('app.alert(2)') } }),
  );
  const field = doc.getForm().createTextField('company');
  field.addToPage(page);
  page.node.addAnnot(
    ctx.register(
      ctx.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [0, 0, 10, 10],
        A: { S: 'Launch', F: PDFString.of('calc.exe') },
      }),
    ),
  );
  await doc.attach(Buffer.from('MZ payload'), 'payload.exe', {
    mimeType: 'application/octet-stream',
  });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

async function refusal(bytes: Buffer): Promise<string> {
  try {
    await rebuildVisitorFile(bytes);
  } catch (error) {
    if (error instanceof VisitorFileRefused) return error.reason;
    throw error;
  }
  throw new Error('Not refused');
}

/** Every dictionary in the document, reached or not. */
function dictionaries(doc: PDFDocument): PDFDict[] {
  return doc.context
    .enumerateIndirectObjects()
    .map(([, object]) =>
      object instanceof PDFRawStream ? object.dict : object,
    )
    .filter((object): object is PDFDict => object instanceof PDFDict);
}

describe('rebuildVisitorFile: a PDF', () => {
  it('keeps the pages and their selectable text', async () => {
    const rebuilt = await rebuildVisitorFile(await hostilePdf());
    expect(rebuilt).toMatchObject({ mime: 'application/pdf', ext: 'pdf' });

    const out = await PDFDocument.load(rebuilt.bytes);
    expect(out.getPageCount()).toBe(1);
    const page = out.getPage(0);
    const fonts = page.node.Resources()?.lookup(PDFName.of('Font'), PDFDict);
    expect(fonts?.keys().length).toBeGreaterThan(0);

    const contents = page.node.Contents();
    const streams =
      contents instanceof PDFArray
        ? contents.asArray().map((ref) => out.context.lookup(ref))
        : [contents];
    const drawn = streams
      .map((stream) => inflateSync((stream as PDFRawStream).contents))
      .join('');
    // Helvetica draws WinAnsi codes as hex: "Kontor".
    expect(drawn).toContain('4B6F6E746F72');
  });

  it('leaves scripts, actions, the form and embedded files behind', async () => {
    const source = await hostilePdf();
    // The fixture really carries them, or the test proves nothing.
    for (const marker of [
      '/JavaScript',
      '/Launch',
      '/AcroForm',
      '/EmbeddedFile',
    ]) {
      expect(source.toString('latin1')).toContain(marker);
    }

    const out = await PDFDocument.load(
      (await rebuildVisitorFile(source)).bytes,
    );
    for (const key of ['OpenAction', 'AA', 'Names', 'AcroForm']) {
      expect(out.catalog.has(PDFName.of(key))).toBe(false);
    }
    for (const page of out.getPages()) {
      const keys = page.node.keys().map((key) => key.decodeText());
      expect(ALLOWED_PAGE_KEYS).toEqual(expect.arrayContaining(keys));
    }
    const types = dictionaries(out).flatMap((dict) =>
      ['S', 'Type', 'Subtype'].map((key) =>
        dict.get(PDFName.of(key))?.toString(),
      ),
    );
    for (const banned of [
      '/JavaScript',
      '/Launch',
      '/EmbeddedFile',
      '/Filespec',
      '/Annot',
      '/Widget',
    ]) {
      expect(types).not.toContain(banned);
    }
  });

  it('refuses a PDF with a password as locked', async () => {
    const plain = (await hostilePdf()).toString('latin1');
    const at = plain.lastIndexOf('/Root');
    const locked =
      plain.slice(0, at) +
      '/Encrypt << /Filter /Standard /V 1 /R 2 /O <00> /U <00> /P -4 >>\n' +
      plain.slice(at);
    expect(await refusal(Buffer.from(locked, 'latin1'))).toBe('pdf-locked');
  });

  it('refuses a PDF it cannot read rather than passing it on', async () => {
    expect(await refusal(Buffer.from('%PDF-1.7\nnot really a pdf'))).toBe(
      'file-unreadable',
    );
  });
});

describe('rebuildVisitorFile: a picture', () => {
  const picture = (
    format: 'jpeg' | 'png' | 'webp' | 'gif',
    width = 20,
    height = 10,
  ) =>
    sharp({ create: { width, height, channels: 3, background: '#336699' } })
      [format]()
      .toBuffer();

  it('encodes a JPEG again without its metadata, turned as it was shown', async () => {
    const tagged = await sharp(await picture('jpeg'))
      .withExif({ IFD0: { Copyright: 'secret' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(tagged).metadata()).exif).toBeDefined();

    const rebuilt = await rebuildVisitorFile(tagged);
    expect(rebuilt).toMatchObject({ mime: 'image/jpeg', ext: 'jpg' });
    const meta = await sharp(rebuilt.bytes).metadata();
    expect(meta.exif).toBeUndefined();
    expect([meta.width, meta.height]).toEqual([10, 20]);
  });

  it('keeps a PNG a PNG', async () => {
    const rebuilt = await rebuildVisitorFile(await picture('png'));
    expect(rebuilt).toMatchObject({ mime: 'image/png', ext: 'png' });
    expect((await sharp(rebuilt.bytes).metadata()).format).toBe('png');
  });

  it('refuses a picture too large to decode safely, by its header', async () => {
    const huge = await sharp({
      create: { width: 8000, height: 7000, channels: 3, background: '#000' },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(await refusal(huge)).toBe('picture-too-large');
  });

  it('refuses a truncated picture as unreadable', async () => {
    const whole = await picture('jpeg', 200, 200);
    expect(await refusal(whole.subarray(0, whole.length / 2))).toBe(
      'file-unreadable',
    );
  });
});

describe('rebuildVisitorFile: refused types', () => {
  it.each([
    [
      'a WebP',
      () =>
        sharp({
          create: { width: 4, height: 4, channels: 3, background: '#fff' },
        })
          .webp()
          .toBuffer(),
    ],
    [
      'a GIF',
      () =>
        sharp({
          create: { width: 4, height: 4, channels: 3, background: '#fff' },
        })
          .gif()
          .toBuffer(),
    ],
    [
      'an SVG',
      async () =>
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        ),
    ],
    ['a Word file', async () => Buffer.from('PK\u0003\u0004word/document.xml')],
    [
      'an executable with a PDF signature further in',
      async () => Buffer.from('MZ\u0090\u0000 %PDF-1.7'),
    ],
  ])('refuses %s by its content', async (_, make) => {
    expect(await refusal(await make())).toBe('file-type-not-accepted');
  });

  it('refuses a file over the cap before reading it', async () => {
    expect(await refusal(Buffer.alloc(VISITOR_FILE_MAX_UPLOAD_BYTES + 1))).toBe(
      'file-too-large',
    );
  });
});
