import { InjectionToken } from '@angular/core';

/** The shop's own address without a trailing slash, for what must name it
 * whole: structured data (NFR-SEO-07). In the browser the address it is on;
 * the server provides the configured one. */
export const PUBLIC_ORIGIN = new InjectionToken<string>('PUBLIC_ORIGIN', {
  providedIn: 'root',
  factory: () => location.origin,
});

/** A root-relative path on the shop, or an address that is already whole. */
export function absoluteUrl(origin: string, path: string): string {
  return path.startsWith('/') ? `${origin}${path}` : path;
}
