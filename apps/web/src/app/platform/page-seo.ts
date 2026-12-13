import { DestroyRef, DOCUMENT, effect, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { DeploymentConfig } from '@b2b-catalog-platform/shared/platform';

import { DEPLOYMENT_CONFIG } from './config/deployment-config';

/** The shop's own document title, for a page that has no name of its own. */
export function shopTitle(branding: {
  readonly name: string;
  readonly tagline: string;
}): string {
  return `${branding.name} — ${branding.tagline}`;
}

/** A description from rich text, cut to what a result or preview shows. */
export function textExcerpt(
  html: string | null | undefined,
): string | undefined {
  return html ? excerpt(html.replace(/<[^>]*>/g, ' ')) : undefined;
}

/** Plain text cut to what a result or preview shows; for names, which may
 * hold a `<` that is no tag. */
export function excerpt(text: string): string | undefined {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat) return undefined;
  return flat.length > 160 ? `${flat.slice(0, 157).trimEnd()}…` : flat;
}

/** The `<title>` as `"<page> — <shop>"` and the meta description, for SSR and
 * navigation alike (NFR-SEO-01); the shop's own title while the name is null.
 * The description and the link preview (NFR-SEO-06) take the shop's tagline
 * and picture for what the page lacks, and a page out of the index says
 * nothing. Call in an injection context. */
export function usePageSeo(opts: {
  name: () => string | null | undefined;
  description?: () => string | null | undefined;
  /** The preview's picture, root-relative or absolute; SSR makes it absolute. */
  image?: () => string | null | undefined;
  /** Schema.org nodes for search engines (NFR-SEO-07), whole addresses only.
   * None while the page is out of the index. */
  structuredData?: () => readonly StructuredNode[] | null | undefined;
  /** Out of the index (NFR-SEO-04); a function for a page that learns it late. */
  noindex?: boolean | (() => boolean);
  /** For a page whose URL is the credential, so a link off it cannot pass the
   * token on in `Referer`. */
  noreferrer?: boolean;
}): void {
  const title = inject(Title);
  const meta = inject(Meta);
  const branding = inject(DEPLOYMENT_CONFIG).branding;

  effect(() => {
    const name = opts.name();
    title.setTitle(name ? `${name} — ${branding.name}` : shopTitle(branding));
  });

  const noindex = opts.noindex;
  const hidden = () =>
    noindex === true || (typeof noindex === 'function' && noindex());
  usePreview(meta, branding, hidden, opts);
  const describeData = opts.structuredData;
  if (describeData) {
    useStructuredData(() => (hidden() ? null : describeData()));
  }

  if (noindex) {
    // Only its own tag: a non-indexable deployment's stays.
    let added = false;
    const unmark = () => {
      if (added) meta.removeTag('name="robots"');
      added = false;
    };
    effect(() => {
      const wanted = hidden();
      if (wanted && !meta.getTag('name="robots"')) {
        meta.addTag({ name: 'robots', content: 'noindex' });
        added = true;
      } else if (!wanted) {
        unmark();
      }
    });
    inject(DestroyRef).onDestroy(unmark);
  }

  if (opts.noreferrer) {
    // Removed on leaving, or the whole app would go referrer-less.
    meta.updateTag({ name: 'referrer', content: 'no-referrer' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="referrer"'));
  }

  // Set or removed on every page, so none keeps the last page's.
  effect(() => {
    const description = hidden()
      ? null
      : opts.description?.() || branding.tagline;
    if (description) {
      meta.updateTag({ name: 'description', content: description });
    } else {
      meta.removeTag('name="description"');
    }
  });
}

type Branding = DeploymentConfig['branding'];

/** Removed with the page, so the next page never inherits a picture. */
const PREVIEW_TAGS = [
  'property="og:title"',
  'property="og:description"',
  'property="og:image"',
  'property="og:type"',
  'property="og:site_name"',
  'name="twitter:card"',
];

/**
 * Open Graph, which messengers and networks read, and X's card type. A page
 * out of the index says no more than the shop's name: a link to it may carry
 * what is not public. `og:url` is the server's, beside the canonical link.
 */
function usePreview(
  meta: Meta,
  branding: Branding,
  hidden: () => boolean,
  opts: Parameters<typeof usePageSeo>[0],
): void {
  const shopImage = branding.shareImage ? `/${branding.shareImage}` : null;
  effect(() => {
    const name = opts.name();
    const shown = !hidden();
    const title = shown && name ? name : branding.name;
    const description = shown ? opts.description?.() || branding.tagline : null;
    const image = shown ? opts.image?.() || shopImage : null;

    meta.updateTag({ property: 'og:site_name', content: branding.name });
    meta.updateTag({ property: 'og:type', content: 'website' });
    meta.updateTag({ property: 'og:title', content: title });
    setOrRemove(meta, 'og:description', description);
    setOrRemove(meta, 'og:image', image);
    meta.updateTag({
      name: 'twitter:card',
      content: image ? 'summary_large_image' : 'summary',
    });
  });
  inject(DestroyRef).onDestroy(() => {
    for (const tag of PREVIEW_TAGS) meta.removeTag(tag);
  });
}

function setOrRemove(
  meta: Meta,
  property: string,
  content: string | null | undefined,
): void {
  if (content) meta.updateTag({ property, content });
  else meta.removeTag(`property="${property}"`);
}

/** One schema.org node, `@type` and its properties. */
export type StructuredNode = Readonly<Record<string, unknown>> & {
  readonly '@type': string;
};

/** Escapes `<` so no value can close the script element early. */
function jsonLd(nodes: readonly StructuredNode[]): string {
  const graph = { '@context': 'https://schema.org', '@graph': nodes };
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}

const STRUCTURED_DATA_ID = 'page-structured-data';

/** One `<script type="application/ld+json">` in the head, the page's own. */
function useStructuredData(
  nodes: () => readonly StructuredNode[] | null | undefined,
): void {
  const document = inject(DOCUMENT);
  let element: HTMLScriptElement | null = null;
  const remove = () => {
    (element ?? document.getElementById(STRUCTURED_DATA_ID))?.remove();
    element = null;
  };
  effect(() => {
    const current = nodes();
    if (!current?.length) {
      remove();
      return;
    }
    if (!element) {
      // The server's copy outlives hydration, as the head is not hydrated.
      element =
        (document.getElementById(STRUCTURED_DATA_ID) as HTMLScriptElement) ??
        document.createElement('script');
      element.id = STRUCTURED_DATA_ID;
      element.type = 'application/ld+json';
      document.head.appendChild(element);
    }
    element.textContent = jsonLd(current);
  });
  inject(DestroyRef).onDestroy(remove);
}
