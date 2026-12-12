/** Where a counted search ended: on its results page, or in the search
 * field's suggestions, picked from or left (FR-ADM-24). */
export const SEARCH_WAYS = ['results', 'suggestions'] as const;
export type SearchWay = (typeof SEARCH_WAYS)[number];

/** Queries in a list's first read. */
export const SEARCHES_LISTED = 15;

/** How many more queries each further read of a list asks for. */
export const SEARCHES_MORE = 50;

/** The deepest one read of a list goes. */
export const SEARCHES_MAX_LISTED = 1000;

/** How long search counts are kept when the deployment names no period. */
export const DEFAULT_SEARCH_DAYS = 90;
