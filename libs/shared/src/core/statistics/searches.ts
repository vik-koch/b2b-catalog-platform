/** Where a counted search ended: on its results page, or in the search
 * field's suggestions, picked from or left (FR-ADM-24). */
export const SEARCH_WAYS = ['results', 'suggestions'] as const;
export type SearchWay = (typeof SEARCH_WAYS)[number];

/** How long search counts are kept when the deployment names no period. */
export const DEFAULT_SEARCH_DAYS = 90;
