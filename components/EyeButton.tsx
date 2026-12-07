"use client";

import { useEffect, useRef } from "react";

/** A small "Work" pill with an eye that blinks now and then. */
export default function EyeButton({ href, label = "Work" }: { href: string; label?: string }) {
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
      className="group inline-flex h-9 shrink-0 self-start sm:self-auto items-center gap-2.5 rounded-full border border-line pl-3.5 pr-4 text-[13px] leading-none text-paper transition-[background-color,border-color,color] duration-300 hover:border-paper hover:bg-paper hover:text-ink"
    >
      <svg viewBox="0 0 20 12" width="20" height="12" className="block shrink-0 overflow-visible" aria-hidden>
        <g ref={lid} style={{ transformOrigin: "10px 6px", transformBox: "view-box" }}>
          <path
            d="M1 6 Q 10 -2.6 19 6 Q 10 14.6 1 6 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx="10" cy="6" r="2.5" fill="currentColor" />
        </g>
      </svg>
      {label}
    </a>
  );
}
