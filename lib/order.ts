import type { Arrangement, Composed, Item, SiteData } from "./types";

/** Order a section's items: ids listed in `order` first (in that order), the rest in default order. */
export function orderItems<T extends { id: string }>(items: T[], order?: string[]): T[] {
  if (!order?.length) return items;
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...items].sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || items.indexOf(a) - items.indexOf(b));
}

/** Apply a view: chosen sections first (in that order), then every other section in the default
 *  order; items within a section in the chosen order. Highlighted items are pulled to the top and
 *  not repeated below. Items and sections left out of the view, and empty sections, are dropped. */
export function compose(data: SiteData, a: Arrangement = {}): Composed {
  const hiddenItems = new Set(a.hiddenItems ?? []);
  const hiddenGroups = new Set(a.hiddenGroups ?? []);
  const visible = data.items.filter((i) => !i.hidden && !hiddenItems.has(i.id) && !hiddenGroups.has(i.groupId));
  const byId = new Map(visible.map((i) => [i.id, i]));
  const featured = (a.featured?.length ? a.featured : data.home.featured)
    .map((id) => byId.get(id))
    .filter((i): i is Item => Boolean(i));
  const featuredIds = new Set(featured.map((i) => i.id));

  const known = new Set(data.groups.map((g) => g.id));
  const lead = (a.groups ?? []).filter((id) => known.has(id));
  const leadSet = new Set(lead);
  const groupOrder = [...lead, ...data.groups.map((g) => g.id).filter((id) => !leadSet.has(id))];
  const groupById = new Map(data.groups.map((g) => [g.id, g]));

  const sections = groupOrder
    .filter((gid) => !hiddenGroups.has(gid))
    .map((gid) => ({
      id: gid,
      title: groupById.get(gid)!.title,
      items: orderItems(
        visible.filter((i) => i.groupId === gid && !featuredIds.has(i.id)),
        a.itemOrder?.[gid],
      ),
    }))
    .filter((s) => s.items.length > 0);

  return { featured, sections, total: featured.length + sections.reduce((n, s) => n + s.items.length, 0) };
}
