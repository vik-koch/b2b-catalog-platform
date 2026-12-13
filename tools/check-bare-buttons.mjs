#!/usr/bin/env node
/**
 * Asserts that every <button> in the web app's templates is drawn by a UI
 * library primitive (`uiButton`, `uiIconButton`, `uiTextButton`, `uiSegment`,
 * …), so it takes the shared states, sizes and focus treatment, and a fix to
 * one reaches all.
 *
 * A button whose shape no primitive has (a key welded to a field, a tab of
 * the bottom bar) is listed below with the reason, and counted per file: a
 * second bare button in a file with one allowed fails as well. The UI
 * library is not checked, as it is where the primitives are made.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** Reviewed: file → how many bare buttons it may hold, and why. */
const ALLOWED = {
  'apps/web/src/app/core/catalog/buying/product-buy-controls.ts': [
    2,
    'the stepper keys, welded to the quantity field between them',
  ],
  'apps/web/src/app/storefront/catalog/search/search-field.ts': [
    2,
    'the submit, welded to the field; "show all" ends the suggestion panel',
  ],
  'apps/web/src/app/storefront/shell/bottom-nav.ts': [
    2,
    'tabs of the bottom bar, drawn like its links',
  ],
  'apps/web/src/app/storefront/shell/search-overlay.ts': [
    1,
    'the dimmed page behind the phone search, which closes it',
  ],
  'apps/web/src/app/storefront/shell/scroll-to-top.ts': [
    1,
    'an outlined disc that greys out while there is nothing to go up to',
  ],
  'apps/web/src/app/storefront/shell/footer.ts': [
    1,
    'cookie settings, drawn like the footer links beside it',
  ],
  'apps/web/src/app/storefront/ordering/cart/cart-page.ts': [
    1,
    '"delete selected": a red glyph and words, disabled until a tick',
  ],
  'apps/web/src/app/core/catalog/product-page/ui/product-variant-list.ts': [
    1,
    'the variant chips, drawn like the pictureless ones beside them',
  ],
  'apps/web/src/app/storefront/catalog/ui/product-variants-mark.ts': [
    1,
    "a card's badge: a glyph and a word drawn as a link",
  ],
  'apps/web/src/app/admin/shell/edit-mode-toggle.ts': [
    1,
    'the floating edit-mode pill, filled while on',
  ],
  'apps/web/src/app/admin/catalog/attributes/attribute-inventory-page.ts': [
    1,
    "a row's title, which opens the row",
  ],
};

const UI_DIRECTIVE = /^\[?ui[A-Z]\w*\]?$/;

const files = execFileSync('git', ['ls-files', 'apps/web/src/**/*.ts'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((file) => file && !file.endsWith('.spec.ts'));

const problems = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const bare = [];
  for (const { text, offset } of templates(source)) {
    for (const tag of buttonTags(text)) {
      if (attributeNames(tag.attrs).some((name) => UI_DIRECTIVE.test(name)))
        continue;
      bare.push(lineAt(source, offset + tag.at));
    }
  }
  const [allowed = 0] = ALLOWED[file] ?? [];
  if (bare.length > allowed) {
    problems.push(
      `${file}: ${bare.length} bare <button> (line ${bare.join(', ')})` +
        (allowed ? `, ${allowed} allowed` : ''),
    );
  }
}

for (const [file, [allowed]] of Object.entries(ALLOWED)) {
  if (!files.includes(file)) problems.push(`${file}: listed but not found`);
  else if (count(file) < allowed)
    problems.push(`${file}: fewer bare buttons than the ${allowed} listed`);
}

if (problems.length) {
  console.error(
    'check-bare-buttons: a <button> needs a UI primitive (uiButton, ' +
      'uiIconButton, uiTextButton, …), or a reviewed entry in this script:',
  );
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`check-bare-buttons: every button has a primitive or a reason.`);

function count(file) {
  const source = readFileSync(file, 'utf8');
  let n = 0;
  for (const { text } of templates(source)) {
    for (const tag of buttonTags(text)) {
      if (!attributeNames(tag.attrs).some((name) => UI_DIRECTIVE.test(name)))
        n++;
    }
  }
  return n;
}

/** Each inline `template:` literal, without its HTML comments. */
function* templates(source) {
  const start = /\btemplate:\s*`/g;
  let match;
  while ((match = start.exec(source))) {
    const from = match.index + match[0].length;
    const to = source.indexOf('`', from);
    // Blanked rather than cut, so offsets still point into the source.
    const text = source
      .slice(from, to)
      .replace(/<!--[\s\S]*?-->/g, (comment) => ' '.repeat(comment.length));
    yield { text, offset: from };
  }
}

/** Every `<button …>` opening tag; a `>` inside a quoted binding is not its end. */
function* buttonTags(text) {
  const open = /<button\b/g;
  let match;
  while ((match = open.exec(text))) {
    let quote = null;
    let i = match.index + match[0].length;
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === '>') break;
    }
    yield { at: match.index, attrs: text.slice(match.index + 7, i) };
  }
}

function attributeNames(attrs) {
  const names = [];
  const attr = /([^\s=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
  let match;
  while ((match = attr.exec(attrs))) names.push(match[1]);
  return names;
}

function lineAt(source, offset) {
  return source.slice(0, offset).split('\n').length;
}
