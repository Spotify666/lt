"use client";

import { useEffect, useRef } from "react";

/** A small "View work" pill with an eye that blinks now and then. */
export default function EyeButton({ href, label = "View work" }: { href: string; label?: string }) {
  const lid = useRef<SVGGElement>(null);

  useEffect(() => {
    const l = lid.current;
    if (!l || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setTimeout>;
    const blink = () => {
      l.animate(
        [{ transform: "scaleY(1)" }, { transform: "scaleY(0.1)" }, { transform: "scaleY(1)" }],
        { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      );
      t = setTimeout(blink, 2400 + Math.random() * 3600);
    };
    t = setTimeout(blink, 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <a
      href={href}
      className="group inline-flex h-9 shrink-0 self-start sm:self-auto items-center gap-2 rounded-full border border-line px-3.5 text-[13px] text-paper transition-[background-color,border-color,color] duration-300 hover:border-paper hover:bg-paper hover:text-ink"
    >
      <svg viewBox="0 0 24 16" className="w-[18px]" aria-hidden>
        <g ref={lid} style={{ transformOrigin: "12px 8px" }}>
          <path d="M1 8 C 5 2, 19 2, 23 8 C 19 14, 5 14, 1 8 Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="8" r="2.6" fill="currentColor" />
        </g>
      </svg>
      {label}
    </a>
  );
}
