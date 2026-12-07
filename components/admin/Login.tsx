"use client";

import { motion } from "motion/react";
import { useActionState, useEffect, useRef, useState } from "react";
import { loginAction } from "@/app/admin/actions";

const LEN = 4;

export default function Login() {
  const [state, action, pending] = useActionState(loginAction, {} as { error?: string });
  const [code, setCode] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => {
    if (!state.error) return;
    setCode("");
    setShakeKey((k) => k + 1);
    input.current?.focus();
  }, [state]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 text-center">
      <p className="label text-mute">Admin</p>
      <h1 className="mt-3 font-serif text-5xl leading-none">Enter code</h1>
      <form
        ref={form}
        action={action}
        className="mt-10 flex flex-col items-center"
      >
        <motion.label
          key={state.error ? shakeKey : "ok"}
          animate={state.error ? { x: [0, -8, 8, -5, 5, 0] } : {}}
          transition={{ duration: 0.36 }}
          className="relative flex cursor-text gap-3"
          onClick={() => input.current?.focus()}
        >
          {Array.from({ length: LEN }).map((_, i) => {
            const filled = i < code.length;
            const active = i === code.length && !pending;
            return (
              <span
                key={i}
                className={`grid size-14 place-items-center rounded-xl border transition-colors duration-200 ${
                  active ? "border-paper/40" : "border-line"
                } bg-ink-2`}
              >
                <motion.span
                  initial={false}
                  animate={{ scale: filled ? 1 : 0, opacity: filled ? 1 : 0 }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0.3 }}
                  className="block size-2.5 rounded-full bg-paper"
                />
              </span>
            );
          })}
          <input
            ref={input}
            name="password"
            value={code}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={LEN}
            aria-label="Admin code"
            disabled={pending}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, LEN);
              setCode(v);
              if (v.length === LEN) requestAnimationFrame(() => form.current?.requestSubmit());
            }}
            className="absolute inset-0 opacity-0"
          />
        </motion.label>
        <p role="alert" className="mt-6 min-h-5 text-[13px] text-red-300">
          {pending ? <span className="text-mute">Checking…</span> : state.error}
        </p>
      </form>
    </main>
  );
}
