import "server-only";
import { platformOf, thumbFor } from "./media";
import type { Group, Item } from "./types";

type LtLink = {
  id: string | number;
  title?: string;
  url?: string;
  type?: string;
  position?: number;
  parent?: { id?: string | number } | null;
};

const clean = (t = "") => t.replace(/\s+/g, " ").replace(/\s*\|\s*/g, " | ").trim();

/** Reads the public Linktree page and returns its groups and links in Linktree order. */
export async function fetchLinktree(url: string): Promise<{ groups: Group[]; items: Item[] }> {
  const res = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; PortfolioSync/1.0)" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Linktree returned ${res.status}`);
  const html = await res.text();
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Could not read the Linktree page format.");
  const links: LtLink[] = JSON.parse(m[1])?.props?.pageProps?.links ?? [];
  const top = links.filter((l) => !l.parent).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const groups: Group[] = [];
  const items: Item[] = [];
  const mk = (l: LtLink, groupId: string): Item => {
    const u = (l.url ?? "").trim();
    return {
      id: `i${l.id}`,
      ltId: String(l.id),
      title: clean(l.title) || "Untitled",
      url: u,
      groupId,
      platform: platformOf(u),
      thumb: thumbFor(u),
      vertical: u.includes("/shorts/"),
      hidden: false,
      source: "linktree",
    };
  };
  for (const l of top) {
    if (l.type === "GROUP") groups.push({ id: `g${l.id}`, title: clean(l.title), ltId: String(l.id) });
    else if (l.url) items.push(mk(l, "gfeatured"));
  }
  for (const g of groups) {
    links
      .filter((l) => String(l.parent?.id) === g.ltId && l.url)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .forEach((l) => items.push(mk(l, g.id)));
  }
  return { groups, items };
}
