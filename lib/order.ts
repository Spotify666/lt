import type { Composed, SiteData } from "./types";

/** Apply a precedence list: chosen groups first (in that order), then every other group in the
 *  default order. Featured items are pulled to the top and not repeated below. Hidden items and
 *  empty groups are dropped. */
export function compose(
  data: SiteData,
  order: { groups?: string[]; featured?: string[] } = {},
): Composed {
  const visible = data.items.filter((i) => !i.hidden);
  const byId = new Map(visible.map((i) => [i.id, i]));
  const featured = (order.featured ?? data.home.featured)
    .map((id) => byId.get(id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));
  const featuredIds = new Set(featured.map((i) => i.id));

  const known = new Set(data.groups.map((g) => g.id));
  const lead = (order.groups ?? []).filter((id) => known.has(id));
  const leadSet = new Set(lead);
  const groupOrder = [...lead, ...data.groups.map((g) => g.id).filter((id) => !leadSet.has(id))];
  const groupById = new Map(data.groups.map((g) => [g.id, g]));

  const sections = groupOrder
    .map((gid) => ({
      id: gid,
      title: groupById.get(gid)!.title,
      items: visible.filter((i) => i.groupId === gid && !featuredIds.has(i.id)),
    }))
    .filter((s) => s.items.length > 0);

  return { featured, sections, total: featured.length + sections.reduce((n, s) => n + s.items.length, 0) };
}
