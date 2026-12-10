import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gte, isNull, or, SQL } from 'drizzle-orm';

import {
  effectiveTaxRate,
  joinAttributeKey,
  ProductDetail,
  ProductDetailAttribute,
  PublicDocument,
  publicDocumentSchema,
  TaxConfig,
} from '@b2b-catalog-platform/shared/core/catalog';
import {
  keptDocumentUrl,
  shopToday,
} from '@b2b-catalog-platform/shared/platform';

import { SHOP_TIME_ZONE } from '../../platform/config/deployment-config';
import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { TAX_CONFIG } from './catalog-config';
import {
  attributeDefinitions,
  categories,
  categoryAttributes,
  documentProducts,
  documents,
  productAttributes,
  products,
} from './catalog-schema';
import { ancestorsOf, CategoryRow } from './catalog-tree';
import {
  categoryChain,
  DefinitionRow,
  resolveCategoryDefinitions,
} from './category-filters';
import { pairedCountOf } from './product-pairings';
import { livePriceMinor } from './product-price';
import {
  availabilityColumns,
  boxDimensionsOf,
  packagingOf,
  partsColumns,
  pictureColumns,
  picturesOf,
  unitColumns,
  unitPricesOf,
} from './product-view';

/**
 * The catalog reads both audiences make: the category rows, a category's
 * filter panel, and a product as its page shows it. The storefront reads a
 * product under its visibility, the admin's preview under none.
 */
@Injectable()
export class CatalogReader {
  constructor(
    @Inject(DRIZZLE) private db: Database,
    @Inject(TAX_CONFIG) private readonly tax: TaxConfig,
    @Inject(SHOP_TIME_ZONE) private readonly timeZone: string,
  ) {}

  categoryRows(): Promise<CategoryRow[]> {
    return this.db
      .select({
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
        shortName: categories.shortName,
        parentId: categories.parentId,
        mark: categories.mark,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  }

  /**
   * The filterable-attribute registry in panel order (FR-ATTR-01). Read on
   * every listing: it is a handful of rows, and it is what turns a URL slug
   * into the attribute key products actually carry.
   */
  attributeDefinitions() {
    return this.db
      .select()
      .from(attributeDefinitions)
      .orderBy(
        asc(attributeDefinitions.sortOrder),
        asc(attributeDefinitions.name),
      );
  }

  /**
   * The filterable attributes one category offers, in its order
   * (FR-ATTR-11): the registry, unless it or an ancestor overlays it
   * (category-filters.ts).
   */
  private async categoryDefinitions(
    categoryId: string,
    rows: CategoryRow[],
  ): Promise<DefinitionRow[]> {
    return (await this.categoryPanels(rows))(categoryId);
  }

  /** Any category's panel from one read of registry and overlays; a listing
   * asks for itself and each chip. */
  async categoryPanels(
    rows: CategoryRow[],
  ): Promise<(categoryId: string) => DefinitionRow[]> {
    const [definitions, overlay] = await Promise.all([
      this.attributeDefinitions(),
      this.db.select().from(categoryAttributes),
    ]);
    return (categoryId) =>
      resolveCategoryDefinitions(
        categoryChain(categoryId, rows),
        definitions,
        overlay,
      );
  }

  /** One product's page, under whatever visibility the caller asks for.
   * `signedIn` opens the documents kept for signed-in visitors (FR-DOC-06). */
  async readProduct(
    slug: string,
    tierId: string | null,
    visibility: SQL | undefined,
    signedIn: boolean,
  ) {
    const [product] = await this.db
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        priceMinor: livePriceMinor(tierId),
        descriptionHtml: products.descriptionHtml,
        ...pictureColumns,
        categoryId: products.categoryId,
        boxVolume: products.boxVolume,
        boxWeight: products.boxWeight,
        boxCount: products.boxCount,
        lineNoteEnabled: products.lineNoteEnabled,
        lineNotePrompt: products.lineNotePrompt,
        taxRate: products.taxRate,
        ...unitColumns,
        ...availabilityColumns,
        ...partsColumns,
        pairedCount: pairedCountOf(),
        deletedAt: products.deletedAt,
        deletedBy: products.deletedBy,
        publishedAt: products.publishedAt,
      })
      .from(products)
      .where(and(eq(products.slug, slug), visibility))
      .limit(1);
    if (!product) return null;

    const rows = await this.categoryRows();
    const category = rows.find((row) => row.id === product.categoryId);
    if (!category) return null;

    const definitions = await this.categoryDefinitions(category.id, rows);
    const attributes = await this.attributesFor(
      product.id,
      new Set(definitions.map((definition) => definition.slug)),
    );

    const documentRows = await this.documentsFor(product.id, signedIn);

    // Only an admin's read reaches a product with no price; it reads as zero.
    const priced = { ...product, priceMinor: product.priceMinor ?? 0 };
    const detail: ProductDetail = {
      slug: product.slug,
      name: product.name,
      prices: unitPricesOf(priced),
      packaging: packagingOf(product),
      boxDimensions: boxDimensionsOf(product),
      descriptionHtml: product.descriptionHtml,
      ...picturesOf(product),
      attributes,
      lineNoteEnabled: product.lineNoteEnabled,
      lineNotePrompt: product.lineNotePrompt,
      availability: product.availability,
      taxRate: effectiveTaxRate(this.tax, product.taxRate),
      pairedCount: product.pairedCount,
      parts: product.parts,
      documents: documentRows,
      category: {
        slug: category.slug,
        name: category.name,
        shortName: category.shortName,
        ancestors: ancestorsOf(category.id, rows),
      },
    };
    return { product: detail, row: product };
  }

  /**
   * A product's attributes in the admin's row order, left-joined to the
   * registry for the unit and the filter link; a key no definition matches
   * still renders (FR-ATTR-02). `filterable` is what the product's category
   * offers (FR-ATTR-11): any other attribute loses only its link, which would
   * lead to a panel that cannot show or clear the filter.
   */
  private async attributesFor(
    productId: string,
    filterable: Set<string>,
  ): Promise<ProductDetailAttribute[]> {
    const rows = await this.db
      .select({
        key: productAttributes.key,
        part: productAttributes.part,
        value: productAttributes.value,
        numeric: productAttributes.valueNumeric,
        unit: attributeDefinitions.unit,
        slug: attributeDefinitions.slug,
        type: attributeDefinitions.type,
      })
      .from(productAttributes)
      .leftJoin(
        attributeDefinitions,
        eq(attributeDefinitions.name, productAttributes.key),
      )
      .where(eq(productAttributes.productId, productId))
      .orderBy(asc(productAttributes.sortOrder));

    return rows.map((row) => ({
      // As the admin wrote it: the part qualifies the row on the page, and
      // the join above matched on the key alone (FR-CAT-10).
      key: joinAttributeKey(row),
      value: row.value,
      unit: row.unit,
      // Only where a facet would actually offer this value: a number
      // attribute's unparseable value has no checkbox to link to (FR-ATTR-03).
      filterSlug:
        row.slug &&
        filterable.has(row.slug) &&
        (row.type !== 'number' || row.numeric !== null)
          ? row.slug
          : null,
    }));
  }

  /**
   * The documents a product page lists (FR-DOC-03), expired ones dropped here
   * so nothing downstream disagrees about what is current. Soonest expiry
   * first, undated ones last. A guest gets only the open parts, and nothing of
   * a document with none: what is kept leaves no trace (FR-DOC-06).
   */
  private async documentsFor(
    productId: string,
    signedIn: boolean,
  ): Promise<PublicDocument[]> {
    const today = shopToday(this.timeZone);
    const rows = await this.db
      .select({
        title: documents.title,
        url: documents.fileUrl,
        contentType: documents.contentType,
        byteSize: documents.byteSize,
        link: documents.link,
        fileKept: documents.fileKept,
        linkKept: documents.linkKept,
      })
      .from(documentProducts)
      .innerJoin(documents, eq(documents.id, documentProducts.documentId))
      .where(
        and(
          eq(documentProducts.productId, productId),
          or(isNull(documents.expiresAt), gte(documents.expiresAt, today)),
        ),
      )
      .orderBy(asc(documents.expiresAt), asc(documents.title));

    // The column is a varchar; the contract's own parse is what decides the
    // type is one it accepts, exactly as the upload's sniff did on the way in.
    return rows.flatMap((row) => {
      const file =
        row.url === null || (row.fileKept && !signedIn) ? null : row.url;
      const link = row.linkKept && !signedIn ? null : row.link;
      if (file === null && link === null) return [];
      return [
        publicDocumentSchema.parse({
          title: row.title,
          file:
            file === null
              ? null
              : {
                  url: row.fileKept ? keptDocumentUrl(file) : file,
                  contentType: row.contentType,
                  byteSize: row.byteSize,
                },
          link,
        }),
      ];
    });
  }
}
