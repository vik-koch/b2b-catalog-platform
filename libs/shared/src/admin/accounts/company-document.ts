/** Where staff open an account's company document (FR-AUTH-14): raw bytes,
 * so outside the contracts. */
export function staffCompanyDocumentPath(userId: string): string {
  return `/api/admin/users/${encodeURIComponent(userId)}/company-document`;
}
