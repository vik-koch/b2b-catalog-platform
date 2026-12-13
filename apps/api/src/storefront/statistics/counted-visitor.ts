import { AuthUser } from '@b2b-catalog-platform/shared/platform';

/** Names crawlers and page-testing tools give themselves, most with a link
 * to their docs. "bot" only before a version or a separator: a phone may be
 * called "CUBOT P30". */
const AUTOMATED =
  /(bot|crawler|spider)[/;)]|\+https?:\/\/|slurp|headless|lighthouse|inspectiontool|externalhit/i;

/**
 * Whether a beacon's sender is counted (FR-ADM-24): staff browsing the shop
 * are no visitors, and neither is a crawler that runs the page's script. The
 * answer is the same either way, so a page cannot tell. The user agent is
 * read for this alone and kept nowhere (NFR-LEGAL-15).
 */
export function countedVisitor(
  user: AuthUser | null,
  userAgent: string | undefined,
): boolean {
  if (user?.role === 'admin' || user?.role === 'manager') return false;
  const agent = userAgent?.trim();
  return !!agent && !AUTOMATED.test(agent);
}
