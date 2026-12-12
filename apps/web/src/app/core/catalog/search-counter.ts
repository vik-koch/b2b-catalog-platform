/** Where a search ended: on its results page, or in the field's suggestions,
 * picked from or left. */
export type SearchEnd = 'results' | 'suggestions';

/**
 * Where a finished search is reported (FR-ADM-24). Catalog may not import
 * statistics, so the app root provides the beacon under this token.
 */
export abstract class SearchCounter {
  /** A query, how many it found and where the visitor finished with it:
   * its first results page, unfiltered, or the suggestions. */
  abstract searched(query: string, results: number, via: SearchEnd): void;
}
