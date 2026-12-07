import { get } from "@vercel/blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import { hasBlob } from "@/lib/store";

const SAFE = /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serves uploaded images (e.g. the owner photo) from the private Blob store.
 *  File names are versioned, so responses are cached for a year. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!SAFE.test(name)) return new Response("Not found", { status: 404 });
  const headers = {
    "content-type": TYPES[name.split(".").pop()!],
    "cache-control": "public, max-age=31536000, immutable",
  };
  if (hasBlob()) {
    const res = await get(`media/${name}`, { access: "private" });
    if (!res || res.statusCode !== 200) return new Response("Not found", { status: 404 });
    return new Response(res.stream, { headers });
  }
  try {
    const buf = await fs.readFile(path.join(process.cwd(), ".data", "media", name));
    return new Response(new Uint8Array(buf), { headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
