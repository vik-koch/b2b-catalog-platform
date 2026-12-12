import { AuthUser } from '@b2b-catalog-platform/shared/platform';

/** Whether a beacon's sender is counted (FR-ADM-24): staff browsing the shop
 * are no visitors, and their answer is the same, so a page cannot tell. */
export function countedVisitor(user: AuthUser | null): boolean {
  return user?.role !== 'admin' && user?.role !== 'manager';
}
