"use client";

import { useEffect, useRef, useState } from "react";

/** Name of the light right now in Hyderabad, the way a camera crew would say it. */
function lightNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const t = h + m / 60;
  if (t >= 5 && t < 6.5) return "first light";
  if (t >= 6.5 && t < 8) return "soft morning";
  if (t >= 8 && t < 16) return "hard daylight";
  if (t >= 16 && t < 18.25) return "golden hour";
  if (t >= 18.25 && t < 19.25) return "blue hour";
  return "night shoot";
}

/** “● Rolling · Hyderabad, golden hour”: a quiet sign that someone is behind the camera. */
export function Rolling() {
  const [light, setLight] = useState<string | null>(null);
  useEffect(() => {
    setLight(lightNow());
    const t = setInterval(() => setLight(lightNow()), 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="rec-dot" aria-hidden />
      <span>Rolling</span>
      <span className={`text-faint transition-opacity duration-700 ${light ? "opacity-100" : "opacity-0"}`}>
        · Hyderabad, {light ?? "…"}
      </span>
    </span>
  );
}

/** A soft cursor that becomes a lens with a word over anything marked data-cursor. Pointer devices only. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    let x = -100,
      y = -100,
      cx = -100,
      cy = -100,
      raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = (e.target as HTMLElement)?.closest?.("[data-cursor]") as HTMLElement | null;
      setLabel(t ? t.dataset.cursor || "" : null);
    };
    const leave = () => {
      x = -100;
      y = -100;
    };
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      if (dot.current) dot.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!on) return null;
  const big = label !== null;
  return (
    <div ref={dot} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[70] mix-blend-difference">
      <div
        className={`label -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full bg-white text-black transition-[width,height,opacity] duration-300 ease-[var(--ease-out-quint)] ${
          big ? "size-[72px] opacity-100" : "size-2 opacity-80"
        }`}
      >
        <span className={`transition-opacity duration-200 ${big && label ? "opacity-100" : "opacity-0"}`}>{label}</span>
      </div>
    </div>
  );
}

/** When the visitor switches tabs, the title whispers. */
export function TabWhisper() {
  useEffect(() => {
    let original = document.title;
    const on = () => {
      if (document.hidden) {
        original = document.title;
        document.title = "Still rolling…";
      } else document.title = original;
    };
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return null;
}
