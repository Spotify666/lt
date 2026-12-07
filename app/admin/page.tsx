import Admin from "@/components/admin/Admin";
import Login from "@/components/admin/Login";
import { isAdmin, passwordConfigured } from "@/lib/auth";
import { getFreshData, hasBlob } from "@/lib/store";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!passwordConfigured()) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
        <p className="label text-mute">Admin</p>
        <h1 className="font-serif text-5xl leading-none">Set a password first.</h1>
        <p className="text-[15px] leading-relaxed text-mute">
          Add an environment variable named <code className="text-paper">ADMIN_PASSWORD</code> in Vercel → this project →
          Settings → Environment Variables, then redeploy.
        </p>
      </main>
    );
  }
  if (!(await isAdmin())) return <Login />;
  const data = await getFreshData();
  return <Admin initial={data} storage={hasBlob() ? "blob" : process.env.VERCEL ? "none" : "local"} />;
}
