export const RESERVED = new Set([
  "admin", "api", "_next", "favicon.ico", "robots.txt", "sitemap.xml", "icon", "apple-icon",
  "opengraph-image", "index", "work", "about", "contact", "login", "logout", "static", "public",
]);

export function toSlug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function slugError(slug: string): string | null {
  if (!slug) return "Keyword is required.";
  if (!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(slug))
    return "Use lowercase letters, numbers and dashes.";
  if (RESERVED.has(slug)) return `"${slug}" is reserved.`;
  return null;
}
