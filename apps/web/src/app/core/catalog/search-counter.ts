/**
 * Where a search results page reports what was searched (FR-ADM-24). Catalog
 * may not import statistics, so the app root provides the beacon under this
 * token.
 */
export abstract class SearchCounter {
  /** A query's first results page, unfiltered, and how many it found. */
  abstract searched(query: string, results: number): void;
}
