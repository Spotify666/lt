import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "lt_admin";
const MAX_AGE = 60 * 60 * 24 * 30;

function token(password: string) {
  return createHmac("sha256", password).update("mouryaila-admin-v1").digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const passwordConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export async function isAdmin() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const c = (await cookies()).get(COOKIE)?.value;
  return Boolean(c && safeEqual(c, token(pw)));
}

export async function login(candidate: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !safeEqual(token(candidate), token(pw))) return false;
  (await cookies()).set(COOKIE, token(pw), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}
