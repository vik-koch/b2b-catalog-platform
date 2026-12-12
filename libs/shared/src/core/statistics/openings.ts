/** The pages whose openings are counted (FR-ADM-24). */
export const OPENED_PAGES = ['product', 'category'] as const;
export type OpenedPage = (typeof OPENED_PAGES)[number];
