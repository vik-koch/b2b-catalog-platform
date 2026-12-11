import * as z from 'zod';

import { companyIdInputSchema, phoneInputSchema } from '../contact-config';
import type { DeepReadonly } from '../deep-readonly';
import { KEYBOARD_LAYOUTS } from '../keyboard-layout';
import { themeConfigSchema } from '../theme-config';
import { assetMarkShape, sizedTogether } from './asset-mark';

/**
 * A line above every page and mail (FR-NAV-08), such as a holiday closure.
 * Config, not text: most deployments have none, and a text has no optional
 * keys. `link` is absolute, as a mail has no page to resolve against.
 */
const shopNoticeSchema = z
  .object({
    text: z.string().min(1),
    link: z
      .object({
        label: z.string().min(1),
        url: z.url({ protocol: /^https?$/ }),
      })
      .strict()
      .optional(),
  })
  .strict();

export type ShopNotice = DeepReadonly<z.infer<typeof shopNoticeSchema>>;

/** Whether `tag` is a language tag `Intl` accepts, in its canonical form:
 * "de-DE", not "de_DE" or "de-de", so a `lang` attribute reads it as written. */
function isLocale(tag: string): boolean {
  try {
    return Intl.getCanonicalLocales(tag)[0] === tag;
  } catch {
    return false;
  }
}

/** Whether `zone` is an IANA zone `Intl` knows, such as "Europe/Berlin". */
function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The platform's own marks for a way to reach the shop (FR-NAV-05). */
export const CONTACT_GLYPHS = [
  'phone',
  'mail',
  'message-circle',
  'send',
  'link',
] as const;

export type ContactGlyph = (typeof CONTACT_GLYPHS)[number];

/** A call, a mail or a page; nothing that runs script or leaves https. */
const CONTACT_HREF = /^(tel:\+?[0-9]+|mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/;

const contactLinkBase = {
  href: z.string().regex(CONTACT_HREF),
  /** The words shown, and what a screen reader hears beside the mark. */
  label: z.string().min(1),
  /** `false` keeps it to the footer and the phone's menu, where every entry
   * shows; the header has room for few. */
  header: z.boolean().optional(),
};

/** One way to reach the shop, marked by a glyph or by a picture. */
const contactLinkSchema = z.union([
  z.object({ ...contactLinkBase, glyph: z.enum(CONTACT_GLYPHS) }).strict(),
  z
    .object({ ...contactLinkBase, ...assetMarkShape })
    .strict()
    .refine(...sizedTogether),
]);

export type ContactLink = DeepReadonly<z.infer<typeof contactLinkSchema>>;

/** In the order they are drawn, the first kept where room runs out. */
const contactLinksSchema = z.array(contactLinkSchema);

/**
 * The keys of `deployment.json` no area claims: the deployment's public
 * facts, read by the web and the API. Injected into every page, so a visitor
 * can read all of it; what only the API needs is `api.json`.
 */
export const deploymentConfigShape = {
  /** The text's language and the conventions of every date, number and
   * amount, so a month name never comes out in another language than its
   * sentence. */
  locale: z.string().refine(isLocale, {
    message: 'not a BCP 47 language tag, such as "de-DE"',
  }),
  /**
   * The shop's own day: an order reference's date, the dates in mails, PDFs
   * and on pages. Checked at boot, as an unknown zone throws only when a date
   * is formatted. Absent means UTC (`shopTimeZone`).
   */
  timeZone: z
    .string()
    .trim()
    .min(1)
    .refine(isTimeZone, 'not a time zone this platform knows')
    .optional(),
  /** Prices are integer minor units; this names their one currency, as
   * ISO 4217 ("EUR"). */
  currency: z.object({ code: z.string() }).strict(),
  branding: z
    .object({
      name: z.string(),
      /** The landing heading, and the `<title>` of a page without its own
       * (`{name} — {tagline}`). */
      tagline: z.string().min(1),
      /** The copyright range's first year; it runs to the current one. */
      startYear: z.number().int(),
      /** The intrinsic size of `assets/logo.svg`, not a display size: it
       * reserves the box, so the search field does not shift on load. */
      logo: z
        .object({
          width: z.number().int().positive(),
          height: z.number().int().positive(),
        })
        .strict(),
      /**
       * A PNG or JPEG in the assets mount, the picture of a shared link to a
       * page with none of its own (NFR-SEO-06). Messengers ignore SVG. Best at
       * 1200×630 with what matters in the centre square, which a square
       * preview keeps.
       */
      shareImage: z.string().min(1).optional(),
      /**
       * `family` is a CSS font-family list; left out, the system stack.
       * `stylesheet` is a file in the assets mount with the @font-face
       * rules, self-hosted so no visitor is announced to a font CDN.
       */
      font: z
        .object({
          family: z.string().min(1),
          stylesheet: z.string().min(1).optional(),
          /** The weight a price is set in (`--font-weight-emphasis`): how
           * heavy reads depends on the face. */
          emphasisWeight: z.number().int().min(100).max(900).optional(),
          /** The face for the API's PDFs (FR-ORD-05), as ttf/otf: a woff2
           * embedded through fontkit is refused by some readers. Left out,
           * the API's own face. */
          pdf: z
            .object({
              regular: z.string().min(1),
              bold: z.string().min(1),
            })
            .strict()
            .optional(),
        })
        .strict()
        .optional(),
      /** The roles of the UI library's ui.css. */
      theme: themeConfigSchema,
    })
    .strict(),
  /** The keyboard layout a query is also read on, for a visitor typing with
   * the wrong one active (FR-SEARCH-08). */
  search: z
    .object({ alternateLayout: z.enum(KEYBOARD_LAYOUTS).optional() })
    .strict()
    .optional(),
  /** Shown in the footer and the phone's menu, and in the header unless an
   * entry says otherwise. */
  contact: contactLinksSchema.optional(),
  notice: shopNoticeSchema.optional(),
  /**
   * The seller in every footer (NFR-LEGAL-02). `registration` holds whole
   * strings ("HRB 123456"), as which numbers to quote is the jurisdiction's.
   * It has no contact of its own: `contact` is how to reach the seller too.
   */
  seller: z
    .object({
      name: z.string().min(1),
      registration: z.array(z.string().min(1)).min(1),
    })
    .strict()
    .optional(),
  /** The country code is fixed and shown beside the field; the mask
   * groups the national part as it is typed. */
  phoneInput: phoneInputSchema.optional(),
  /** The registration number a company gives (FR-AUTH-01): one format
   * or several, then with a picker. The API applies the same rule. */
  companyIdInput: companyIdInputSchema.optional(),
};

/** The keys no area claims; an area reads its block through its own token
 * or loader. */
export type DeploymentConfig = DeepReadonly<
  z.infer<z.ZodObject<typeof deploymentConfigShape>>
>;
