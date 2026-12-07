import "server-only";
import { get, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import { promises as fs } from "node:fs";
import path from "node:path";
import seed from "./seed.json";
import type { SiteData } from "./types";

export const DATA_TAG = "site-data";
const BLOB_PATH = "portfolio/site.json";
const LOCAL_FILE = path.join(process.cwd(), ".data", "site.json");

/** Blob is used when the store is connected (token or OIDC store id present). Otherwise a local
 *  JSON file is used so the site also runs in development without any setup. */
export const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

function normalize(raw: unknown): SiteData {
  const d = (raw ?? {}) as Partial<SiteData>;
  const s = seed as SiteData;
  return {
    version: 1,
    profile: (() => {
      const p = { ...s.profile, ...(d.profile ?? {}) };
      // The name was first imported as one word; it is two.
      if (p.name === "Mouryaila") p.name = "Mourya Ila";
      return p;
    })(),
    groups: d.groups ?? s.groups,
    items: d.items ?? s.items,
    home: d.home ?? s.home,
    views: d.views ?? [],
    updatedAt: d.updatedAt ?? null,
  };
}

async function readRaw(): Promise<SiteData> {
  if (hasBlob()) {
    const res = await get(BLOB_PATH, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return normalize(seed);
    return normalize(JSON.parse(await new Response(res.stream).text()));
  }
  try {
    return normalize(JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")));
  } catch {
    return normalize(seed);
  }
}

/** Cached read. Invalidated by tag whenever the admin saves. */
const cachedRead = unstable_cache(readRaw, ["site-data-v2"], { tags: [DATA_TAG] });
export const getData = async () => normalize(await cachedRead());

/** Uncached read for the admin, so edits always start from the latest saved version. */
export const getFreshData = readRaw;

export async function saveData(data: SiteData) {
  const updatedAt = new Date().toISOString();
  const body = JSON.stringify({ ...data, updatedAt });
  if (hasBlob()) {
    await put(BLOB_PATH, body, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    // Storage takes a few seconds to serve the new copy everywhere. Wait for it (up to ~12s),
    // so a link copied right after saving opens with the change.
    for (let i = 0; i < 16; i++) {
      if ((await readRaw()).updatedAt === updatedAt) break;
      await new Promise((r) => setTimeout(r, 750));
    }
    return;
  }
  if (process.env.VERCEL) throw new Error("Storage is not connected. Connect a Vercel Blob store to this project.");
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, body);
}

/** Stores an uploaded image and returns its public path (/media/<name>). */
export async function saveMedia(name: string, bytes: ArrayBuffer, contentType: string) {
  if (hasBlob()) {
    await put(`media/${name}`, bytes, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
    });
  } else {
    if (process.env.VERCEL) throw new Error("Storage is not connected.");
    const dir = path.join(process.cwd(), ".data", "media");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), new Uint8Array(bytes));
  }
  return `/media/${name}`;
}
