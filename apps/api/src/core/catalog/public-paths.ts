/** The storefront's addresses of catalog pages, as the web routes them. */
export const productPath = (slug: string): string => `/product/${slug}`;
export const categoryPath = (slug: string): string => `/catalog/${slug}`;
