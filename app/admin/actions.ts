"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { isAdmin, login, logout } from "@/lib/auth";
import { fetchLinktree } from "@/lib/linktree";
import { platformOf } from "@/lib/media";
import { slugError, toSlug } from "@/lib/slug";
import { DATA_TAG, getFreshData, saveData, saveMedia } from "@/lib/store";
import type { Group, Item, Profile, SiteData, View } from "@/lib/types";

type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

async function guard() {
  if (!(await isAdmin())) throw new Error("Not signed in.");
}

async function commit(data: SiteData, paths: string[] = []) {
  await saveData(data);
  updateTag(DATA_TAG);
  // A link page that was once "not found" is stored as such; refresh the ones this save touches.
  for (const p of paths) revalidatePath(p);
}

const run = async <T,>(fn: () => Promise<Result<T>>): Promise<Result<T>> => {
  try {
    await guard();
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
};

// Best-effort brute-force guard for the short admin code (per server instance).
const attempts = new Map<string, { n: number; until: number }>();

export async function loginAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now();
  const a = attempts.get(ip);
  if (a && a.until > now) return { error: "Too many tries. Wait 15 minutes." };
  const ok = await login(String(form.get("password") ?? ""));
  if (!ok) {
    const n = (a && a.until === 0 ? a.n : 0) + 1;
    attempts.set(ip, { n: n >= 5 ? 0 : n, until: n >= 5 ? now + 15 * 60_000 : 0 });
    await new Promise((r) => setTimeout(r, 700));
    return { error: n >= 5 ? "Too many tries. Wait 15 minutes." : "That code isn’t right." };
  }
  attempts.delete(ip);
  return {};
}

export async function logoutAction() {
  await logout();
}

export async function saveViewAction(input: {
  originalSlug?: string;
  slug: string;
  label: string;
  note?: string;
  groups: string[];
  featured: string[];
  itemOrder?: Record<string, string[]>;
  hiddenItems?: string[];
  hiddenGroups?: string[];
}): Promise<Result<View>> {
  return run(async () => {
    const data = await getFreshData();
    const slug = toSlug(input.slug);
    const err = slugError(slug);
    if (err) return { ok: false, error: err };
    const label = input.label.trim() || slug;
    const clash = data.views.find((v) => v.slug === slug && v.slug !== input.originalSlug);
    if (clash) return { ok: false, error: `/${slug} is already used by “${clash.label}”.` };

    const groupIds = new Set(data.groups.map((g) => g.id));
    const itemIds = new Set(data.items.map((i) => i.id));
    const now = new Date().toISOString();
    const prev = data.views.find((v) => v.slug === input.originalSlug);
    const view: View = {
      slug,
      label,
      note: input.note?.trim() || undefined,
      groups: [...new Set(input.groups)].filter((g) => groupIds.has(g)),
      featured: [...new Set(input.featured)].filter((i) => itemIds.has(i)),
      itemOrder: Object.fromEntries(
        Object.entries(input.itemOrder ?? {})
          .filter(([g, ids]) => groupIds.has(g) && Array.isArray(ids))
          .map(([g, ids]) => [g, [...new Set(ids)].filter((i) => itemIds.has(i))]),
      ),
      hiddenItems: [...new Set(input.hiddenItems ?? [])].filter((i) => itemIds.has(i)),
      hiddenGroups: [...new Set(input.hiddenGroups ?? [])].filter((g) => groupIds.has(g)),
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };
    data.views = prev ? data.views.map((v) => (v === prev ? view : v)) : [view, ...data.views];
    await commit(data, [`/${slug}`, ...(input.originalSlug && input.originalSlug !== slug ? [`/${input.originalSlug}`] : [])]);
    return { ok: true, data: view };
  });
}

export async function deleteViewAction(slug: string): Promise<Result> {
  return run(async () => {
    const data = await getFreshData();
    data.views = data.views.filter((v) => v.slug !== slug);
    await commit(data, [`/${slug}`]);
    return { ok: true };
  });
}

export async function saveContentAction(input: {
  groups: Group[];
  items: Item[];
  featured: string[];
}): Promise<Result> {
  return run(async () => {
    const data = await getFreshData();
    const groups = input.groups
      .map((g) => ({ ...g, title: g.title.trim() || "Untitled section" }))
      .filter((g, i, a) => a.findIndex((x) => x.id === g.id) === i);
    const gids = new Set(groups.map((g) => g.id));
    const items: Item[] = input.items
      .filter((i) => gids.has(i.groupId) && i.url.trim())
      .map((i) => ({
        ...i,
        title: i.title.trim() || "Untitled",
        url: i.url.trim(),
        platform: platformOf(i.url.trim()),
        thumb: i.thumb?.trim() || null,
      }));
    const iids = new Set(items.map((i) => i.id));
    data.groups = groups;
    data.items = items;
    data.home = { featured: input.featured.filter((id) => iids.has(id)) };
    // keep views consistent with deletions
    data.views = data.views.map((v) => ({
      ...v,
      groups: v.groups.filter((g) => gids.has(g)),
      featured: v.featured.filter((i) => iids.has(i)),
    }));
    await commit(data);
    return { ok: true };
  });
}

export async function saveProfileAction(profile: Profile): Promise<Result> {
  return run(async () => {
    const data = await getFreshData();
    data.profile = {
      ...data.profile,
      name: profile.name.trim() || "Mourya Ila",
      role: profile.role.trim() || "DOP",
      intro: profile.intro?.trim() ?? "",
      instagram: profile.instagram?.trim() || null,
      linktree: profile.linktree?.trim() || data.profile.linktree,
      photo: profile.photo || null,
      showPhoto: Boolean(profile.showPhoto && profile.photo),
    };
    await commit(data);
    return { ok: true };
  });
}

export async function syncLinktreeAction(): Promise<
  Result<{ addedItems: string[]; addedGroups: string[]; missing: string[] }>
> {
  return run(async () => {
    const data = await getFreshData();
    const url = data.profile.linktree || "https://linktr.ee/mouryaila";
    const lt = await fetchLinktree(url);

    const haveGroup = new Set(data.groups.map((g) => g.ltId).filter(Boolean));
    const addedGroups = lt.groups.filter((g) => !haveGroup.has(g.ltId));
    data.groups.push(...addedGroups);

    const haveItem = new Set(data.items.map((i) => i.ltId).filter(Boolean));
    const haveUrl = new Set(data.items.map((i) => i.url));
    const groupByLt = new Map(data.groups.map((g) => [g.ltId, g.id]));
    const addedItems: Item[] = [];
    for (const it of lt.items) {
      if (haveItem.has(it.ltId) || haveUrl.has(it.url)) continue;
      let gid = it.groupId;
      if (gid === "gfeatured" && !data.groups.some((g) => g.id === "gfeatured"))
        data.groups.unshift({ id: "gfeatured", title: "Featured", ltId: null });
      else if (gid !== "gfeatured") gid = groupByLt.get(it.groupId.slice(1)) ?? gid;
      addedItems.push({ ...it, groupId: gid });
    }
    data.items.push(...addedItems);

    const ltIds = new Set(lt.items.map((i) => i.ltId));
    const missing = data.items.filter((i) => i.source === "linktree" && i.ltId && !ltIds.has(i.ltId)).map((i) => i.title);

    if (addedItems.length || addedGroups.length) await commit(data);
    return {
      ok: true,
      data: { addedItems: addedItems.map((i) => i.title), addedGroups: addedGroups.map((g) => g.title), missing },
    };
  });
}

export async function uploadPhotoAction(form: FormData): Promise<Result<string>> {
  return run(async () => {
    const file = form.get("photo");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image." };
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { ok: false, error: "Use a JPG, PNG or WebP image." };
    if (file.size > 4 * 1024 * 1024) return { ok: false, error: "Image is too large (max 4 MB)." };
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const url = await saveMedia(`photo-${Date.now().toString(36)}.${ext}`, await file.arrayBuffer(), file.type);
    return { ok: true, data: url };
  });
}
