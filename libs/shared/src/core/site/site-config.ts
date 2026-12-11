import * as z from 'zod';

import {
  assetMarkShape,
  sizedTogether,
} from '../../platform/config/asset-mark';
import type { DeepReadonly } from '../../platform/deep-readonly';
import { consentConfigSchema } from './consent-config';
import { pagesConfigSchema } from './pages-config';

const mapEmbedSchema = z
  .object({
    /** Bound as a resource URL: the deployment owns it. */
    url: z.string(),
    /** The embed sets cookies, so it waits for consent. */
    consentRequired: z.boolean().optional(),
  })
  .strict();

export type MapEmbed = DeepReadonly<z.infer<typeof mapEmbedSchema>>;

/** An office on the contact page; where goods are collected is `pickup`. */
const contactLocationSchema = z
  .object({
    name: z.string(),
    description: z.string().optional(),
    map: mapEmbedSchema,
  })
  .strict();

export type ContactLocation = DeepReadonly<
  z.infer<typeof contactLocationSchema>
>;

/** Where else the shop exists (FR-NAV-07): a social account, a marketplace. */
const elsewhereLinkSchema = z
  .object({
    /** What a screen reader hears, and the words beside the mark. */
    label: z.string().min(1),
    url: z.string().min(1),
    /** `false` for a mark that already spells the name, as a logotype does. */
    labelShown: z.boolean().optional(),
    ...assetMarkShape,
  })
  .strict()
  .refine(...sizedTogether);

export type ElsewhereLink = DeepReadonly<z.infer<typeof elsewhereLinkSchema>>;

/** The site's block of `deployment.json`. */
export const siteConfigShape = {
  pages: pagesConfigSchema,
  consent: consentConfigSchema,
  /** Off: no banner, and non-essential storage loads ungated, for a
   * jurisdiction that requires no consent. */
  cookieConsentEnabled: z.boolean(),
  locations: z.array(contactLocationSchema),
  /** Who serves the maps, as `{provider}` in the cookie banner and in place
   * of a withheld map. */
  mapProvider: z.string().min(1),
  /** In the order the footer draws them. */
  elsewhere: z.array(elsewhereLinkSchema).optional(),
};

export type SiteConfig = DeepReadonly<
  z.infer<z.ZodObject<typeof siteConfigShape>>
>;
