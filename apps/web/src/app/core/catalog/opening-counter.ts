/** The pages whose openings are counted. */
export type CountedPage = 'product' | 'category';

/**
 * Where a product or category page reports that it was opened (FR-ADM-24).
 * Catalog may not import statistics, so the app root provides the beacon
 * under this token.
 */
export abstract class OpeningCounter {
  /** A page shown with its record, named by the record's slug. */
  abstract opened(page: CountedPage, slug: string): void;
}
