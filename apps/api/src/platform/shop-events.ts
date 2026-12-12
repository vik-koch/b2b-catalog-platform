/** What an area reports having happened, for the shop's statistics. */
export type ShopEvent = 'registration' | 'inquiry';

/**
 * Where a registration or an inquiry is counted as it arrives (FR-ADM-24).
 * Neither area may import statistics, so statistics answers through this and
 * the app root wires it.
 */
export interface ShopEvents {
  /** Never throws: a lost count is no reason to fail what was counted. */
  happened(event: ShopEvent): Promise<void>;
}

export const SHOP_EVENTS = 'SHOP_EVENTS';
