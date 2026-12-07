"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";

export default function Login() {
  const [state, action, pending] = useActionState(loginAction, {} as { error?: string });
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <p className="label text-mute">Admin</p>
      <h1 className="mt-3 font-serif text-5xl leading-none">Sign in</h1>
      <form action={action} className="mt-8 flex flex-col gap-3">
        <label className="label text-faint" htmlFor="pw">Password</label>
        <input
          id="pw"
          name="password"
          type="password"
          autoFocus
          autoComplete="current-password"
          required
          className="h-11 rounded-md border border-line bg-ink-2 px-3 text-[15px] outline-none transition-colors focus:border-paper/40"
        />
        <button
          disabled={pending}
          className="mt-2 h-11 rounded-md bg-paper text-[14px] font-medium text-ink transition-[opacity,transform] active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "Checking…" : "Continue"}
        </button>
        <p role="alert" className="min-h-5 text-[13px] text-red-300">{state.error}</p>
      </form>
    </main>
  );
}
