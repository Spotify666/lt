"use client";

import { useEffect, useRef } from "react";

/**
 * A living eye that leads to the work. The pupil follows the pointer (or wanders on touch
 * screens), the eye blinks now and then, and a slow ring of text turns around it.
 */
export default function EyeButton({ href, label = "Watch the work" }: { href: string; label?: string }) {
  const root = useRef<HTMLAnchorElement>(null);
  const pupil = useRef<SVGGElement>(null);
  const lid = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = root.current;
    const p = pupil.current;
    const l = lid.current;
    if (!el || !p || !l) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0;

    const aim = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2);
      const dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, d / 260) * 7;
      tx = (dx / d) * reach;
      ty = (dy / d) * reach * 0.75;
    };
    const loop = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      p.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      raf = requestAnimationFrame(loop);
    };

    const fine = window.matchMedia("(hover: hover)").matches;
    const onMove = (e: PointerEvent) => aim(e.clientX, e.clientY);
    let wander: ReturnType<typeof setInterval> | undefined;
    if (!still) {
      raf = requestAnimationFrame(loop);
      if (fine) window.addEventListener("pointermove", onMove, { passive: true });
      else
        wander = setInterval(() => {
          const a = Math.random() * Math.PI * 2;
          tx = Math.cos(a) * 6;
          ty = Math.sin(a) * 4;
        }, 1800);
    }

    let blinkT: ReturnType<typeof setTimeout>;
    const blink = () => {
      l.animate(
        [{ transform: "scaleY(1)" }, { transform: "scaleY(0.08)" }, { transform: "scaleY(1)" }],
        { duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      );
      blinkT = setTimeout(blink, 2600 + Math.random() * 3800);
    };
    if (!still) blinkT = setTimeout(blink, 1800);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      clearInterval(wander);
      clearTimeout(blinkT);
    };
  }, []);

  const ring = `${label} · ${label} · `.toUpperCase();

  return (
    <a
      ref={root}
      href={href}
      aria-label={label}
      data-cursor=""
      className="group relative inline-grid size-[104px] shrink-0 place-items-center rounded-full text-paper outline-offset-4 sm:size-[124px]"
    >
      {/* turning ring of text */}
      <svg viewBox="0 0 124 124" className="eye-ring absolute inset-0 size-full" aria-hidden>
        <defs>
          <path id="eye-ring-path" d="M62,62 m-52,0 a52,52 0 1,1 104,0 a52,52 0 1,1 -104,0" />
        </defs>
        <text className="fill-mute font-mono text-[8.6px] tracking-[0.32em] transition-colors duration-300 group-hover:fill-paper">
          <textPath href="#eye-ring-path" textLength="322">
            {ring}
          </textPath>
        </text>
      </svg>
      {/* the eye */}
      <span className="relative grid size-[64px] place-items-center rounded-full border border-line bg-ink-2 transition-[background-color,border-color,transform] duration-500 ease-[var(--ease-out-quint)] group-hover:scale-[1.06] group-hover:border-paper/25 group-hover:bg-paper sm:size-[74px]">
        <svg viewBox="0 0 48 32" className="w-[38px] sm:w-[44px]" aria-hidden>
          <g ref={lid} style={{ transformOrigin: "24px 16px" }}>
            <path
              d="M2 16 C 10 4, 38 4, 46 16 C 38 28, 10 28, 2 16 Z"
              className="fill-none stroke-paper transition-[stroke] duration-500 group-hover:stroke-ink"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <clipPath id="eye-clip">
              <path d="M2 16 C 10 4, 38 4, 46 16 C 38 28, 10 28, 2 16 Z" />
            </clipPath>
            <g clipPath="url(#eye-clip)">
              <g ref={pupil}>
                <circle cx="24" cy="16" r="7.2" className="fill-none stroke-paper transition-[stroke] duration-500 group-hover:stroke-ink" strokeWidth="1.2" />
                <circle cx="24" cy="16" r="3.6" className="fill-paper transition-[fill] duration-500 group-hover:fill-ink" />
                <circle cx="25.6" cy="14.4" r="1" className="fill-ink transition-[fill] duration-500 group-hover:fill-paper" />
              </g>
            </g>
          </g>
        </svg>
      </span>
    </a>
  );
}
