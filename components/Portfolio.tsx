"use client";

import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLATFORM_LABEL, youtubeId } from "@/lib/media";
import type { Composed, Item, Profile } from "@/lib/types";

const EASE = [0.23, 1, 0.32, 1] as const;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

type Props = { profile: Profile; composed: Composed; viewLabel?: string; viewNote?: string };

export default function Portfolio({ profile, composed, viewLabel, viewNote }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const [indexOpen, setIndexOpen] = useState(false);
  const [playing, setPlaying] = useState<Item | null>(null);
  const workRef = useRef<HTMLElement>(null);

  // One continuous number per item, in display order, shared by grid and index.
  const numbered = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    composed.featured.forEach((i) => map.set(i.id, ++n));
    composed.sections.forEach((s) => s.items.forEach((i) => map.set(i.id, ++n)));
    return map;
  }, [composed]);

  const open = useCallback((item: Item) => {
    if (item.platform === "youtube" && youtubeId(item.url)) setPlaying(item);
    else window.open(item.url, "_blank", "noopener,noreferrer");
  }, []);

  const pick = (id: string) => {
    setFilter(id);
    const top = workRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) workRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const sections = filter === "all" ? composed.sections : composed.sections.filter((s) => s.id === filter);
  const [lead, ...restFeatured] = composed.featured;
  const handle = profile.instagram?.replace(/\/$/, "").split("/").pop();

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: EASE }}>
        <Header profile={profile} total={composed.total} onIndex={() => setIndexOpen(true)} />

        <main id="top">
          {/* Intro */}
          <section className="mx-auto max-w-[1440px] px-5 pt-32 pb-12 sm:px-8 sm:pt-40 sm:pb-16">
            <m.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="label text-mute"
            >
              {viewLabel ? (
                <>
                  <span className="text-glow">●</span>&nbsp; Selected for {viewLabel}
                </>
              ) : (
                <>Cinematographer &nbsp;/&nbsp; {profile.role}</>
              )}
            </m.p>
            <m.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.04 }}
              className="mt-5 font-serif text-[clamp(3.25rem,10vw,9.5rem)] leading-[0.88] tracking-[-0.02em]"
            >
              {profile.name}
              <span className="text-mute italic"> — {profile.role}</span>
            </m.h1>
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
            >
              <p className="max-w-[46ch] text-[15px] leading-relaxed text-mute text-pretty">
                {viewNote || profile.intro}
              </p>
              <a href="#work" className="label group inline-flex items-center gap-2 text-paper">
                {composed.total} works
                <span className="transition-transform duration-300 ease-out group-hover:translate-y-0.5">↓</span>
              </a>
            </m.div>
          </section>

          {/* Lead piece, like a showreel slot */}
          {lead && (
            <section className="mx-auto max-w-[1440px] px-5 sm:px-8" aria-label="Featured">
              <button
                onClick={() => open(lead)}
                className="group relative block w-full overflow-hidden rounded-[3px] bg-ink-2 text-left"
              >
                <div className="aspect-[16/9] sm:aspect-[2.2/1]">
                  {lead.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={lead.thumb.replace("hqdefault", "maxresdefault")}
                      onError={(e) => {
                        if (lead.thumb) e.currentTarget.src = lead.thumb;
                      }}
                      alt=""
                      fetchPriority="high"
                      className="h-full w-full object-cover opacity-80 transition-[transform,opacity] duration-700 ease-[var(--ease-out-quint)] group-hover:scale-[1.015] group-hover:opacity-100"
                    />
                  ) : (
                    <Placeholder item={lead} big />
                  )}
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-8">
                  <div>
                    <p className="label text-mute">{pad(1, 3)} &nbsp;/&nbsp; Featured</p>
                    <p className="mt-2 max-w-[28ch] font-serif text-3xl leading-[1.05] sm:text-5xl">{lead.title}</p>
                  </div>
                  <PlayBadge item={lead} large />
                </div>
              </button>
              {restFeatured.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {restFeatured.map((it) => (
                    <Card key={it.id} item={it} n={numbered.get(it.id)!} group="Featured" onOpen={open} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Work */}
          <section id="work" ref={workRef} className="mt-20 sm:mt-28">
            <FilterBar
              sections={composed.sections}
              total={composed.total - composed.featured.length}
              active={filter}
              onPick={pick}
            />
            <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
              <AnimatePresence mode="popLayout" initial={false}>
                {sections.map((s) => (
                  <m.section
                    key={s.id}
                    id={`s-${s.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    className="border-t border-line pt-5 pb-14 first:border-t-0"
                  >
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                      <h2 className="font-serif text-[1.75rem] leading-none sm:text-4xl">{s.title}</h2>
                      <span className="label text-faint">{pad(s.items.length)} works</span>
                    </div>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                      {s.items.map((it) => (
                        <Card key={it.id} item={it} n={numbered.get(it.id)!} group={s.title} onOpen={open} />
                      ))}
                    </div>
                  </m.section>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </main>

        <footer id="contact" className="border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-24">
            <div>
              <p className="label text-mute">Contact</p>
              <p className="mt-4 font-serif text-4xl leading-[1.05] sm:text-6xl">
                Let&rsquo;s make <span className="italic text-mute">something.</span>
              </p>
              {profile.instagram && (
                <a
                  href={profile.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 text-[15px] text-paper underline decoration-line underline-offset-4 transition-colors hover:decoration-paper"
                >
                  Instagram{handle ? ` @${handle}` : ""} ↗
                </a>
              )}
            </div>
            <div className="flex items-center gap-6">
              <a href="#top" className="label text-mute transition-colors hover:text-paper">Top ↑</a>
              <span className="label text-faint">© {new Date().getFullYear()} {profile.name}</span>
            </div>
          </div>
        </footer>

        <IndexOverlay
          open={indexOpen}
          onClose={() => setIndexOpen(false)}
          composed={composed}
          numbered={numbered}
          onOpen={(it) => {
            setIndexOpen(false);
            open(it);
          }}
        />
        <Player item={playing} onClose={() => setPlaying(null)} />
      </MotionConfig>
    </LazyMotion>
  );
}

/* ───────────────────────── Header ───────────────────────── */

function Header({ profile, total, onIndex }: { profile: Profile; total: number; onIndex: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-300 ${
        scrolled ? "border-b border-line bg-ink/80 backdrop-blur-md" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:px-8" aria-label="Main">
        <a href="#top" className="label text-paper">
          {profile.name}
          <span className="text-faint"> &nbsp;—&nbsp; {profile.role}</span>
        </a>
        <div className="flex items-center gap-6 sm:gap-8">
          <a href="#work" className="label hidden text-mute transition-colors hover:text-paper sm:inline">Work</a>
          <button onClick={onIndex} className="label text-mute transition-colors hover:text-paper">
            Index <span className="text-faint">({total})</span>
          </button>
          <a href="#contact" className="label text-mute transition-colors hover:text-paper">Contact</a>
        </div>
      </nav>
    </header>
  );
}

/* ───────────────────────── Filters ───────────────────────── */

function FilterBar({
  sections,
  total,
  active,
  onPick,
}: {
  sections: Composed["sections"];
  total: number;
  active: string;
  onPick: (id: string) => void;
}) {
  const chips = [{ id: "all", title: "All", count: total }, ...sections.map((s) => ({ id: s.id, title: s.title, count: s.items.length }))];
  return (
    <div className="sticky top-14 z-30 mb-6 border-y border-line bg-ink/85 backdrop-blur-md">
      <div className="no-scrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-3 py-2.5 sm:px-6" role="tablist" aria-label="Filter work">
        {chips.map((c) => {
          const on = c.id === active;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={on}
              onClick={() => onPick(c.id)}
              className={`label relative shrink-0 rounded-full px-3 py-1.5 transition-colors duration-200 ${
                on ? "text-ink" : "text-mute hover:text-paper"
              }`}
            >
              {on && (
                <m.span
                  layoutId="chip"
                  className="absolute inset-0 rounded-full bg-paper"
                  transition={{ type: "spring", duration: 0.35, bounce: 0.12 }}
                />
              )}
              <span className="relative">
                {c.title} <span className={on ? "text-ink/50" : "text-faint"}>{c.count}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Card ───────────────────────── */

function Card({ item, n, group, onOpen }: { item: Item; n: number; group: string; onOpen: (i: Item) => void }) {
  const external = !(item.platform === "youtube" && youtubeId(item.url));
  return (
    <button onClick={() => onOpen(item)} className="group block w-full text-left">
      <div className="relative aspect-video overflow-hidden rounded-[3px] bg-ink-2">
        {item.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumb}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-90 transition-[transform,opacity] duration-500 ease-[var(--ease-out-quint)] group-hover:scale-[1.03] group-hover:opacity-100"
          />
        ) : (
          <Placeholder item={item} />
        )}
        <span className="absolute right-3 bottom-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <PlayBadge item={item} />
        </span>
      </div>
      <div className="mt-3 flex items-start gap-3">
        <span className="label mt-[3px] shrink-0 text-faint">{pad(n, 3)}</span>
        <div className="min-w-0">
          <p className="text-[15px] leading-snug text-paper text-pretty transition-colors group-hover:text-white">{item.title}</p>
          <p className="label mt-1.5 text-faint">
            {group} &nbsp;·&nbsp; {PLATFORM_LABEL[item.platform]}
            {external ? " ↗" : ""}
          </p>
        </div>
      </div>
    </button>
  );
}

function Placeholder({ item, big }: { item: Item; big?: boolean }) {
  return (
    <div className="relative flex h-full w-full items-end bg-[radial-gradient(120%_90%_at_100%_0%,#24221d_0%,#121211_55%)] p-4 transition-colors duration-500 group-hover:bg-[radial-gradient(120%_90%_at_100%_0%,#2d2a22_0%,#141413_55%)] sm:p-5">
      <span className="label absolute top-4 left-4 text-faint sm:top-5 sm:left-5">{PLATFORM_LABEL[item.platform]}</span>
      <p className={`font-serif italic leading-[1.05] text-paper/80 ${big ? "text-4xl sm:text-6xl" : "line-clamp-3 text-2xl"}`}>
        {item.title}
      </p>
    </div>
  );
}

function PlayBadge({ item, large }: { item: Item; large?: boolean }) {
  const play = item.platform === "youtube" && youtubeId(item.url);
  return (
    <span
      className={`label inline-flex items-center gap-2 rounded-full bg-paper text-ink ${large ? "px-4 py-2" : "px-3 py-1.5"}`}
    >
      {play ? "▶ Play" : `Open ↗`}
    </span>
  );
}

/* ───────────────────────── Index overlay ───────────────────────── */

function IndexOverlay({
  open,
  onClose,
  composed,
  numbered,
  onOpen,
}: {
  open: boolean;
  onClose: () => void;
  composed: Composed;
  numbered: Map<string, number>;
  onOpen: (i: Item) => void;
}) {
  const [hover, setHover] = useState<Item | null>(null);
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
    };
  }, [open, onClose]);

  const rows = useMemo(
    () => [
      ...composed.featured.map((i) => ({ item: i, group: "Featured" })),
      ...composed.sections.flatMap((s) => s.items.map((i) => ({ item: i, group: s.title }))),
    ],
    [composed],
  );

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label="Index of all work"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          className="fixed inset-0 z-50 overflow-y-auto bg-ink"
          onMouseMove={(e) => {
            if (preview.current) preview.current.style.transform = `translate3d(${e.clientX + 24}px, ${e.clientY - 80}px, 0)`;
          }}
        >
          <div className="sticky top-0 z-10 border-b border-line bg-ink/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:px-8">
              <span className="label text-paper">Index <span className="text-faint">({rows.length})</span></span>
              <button autoFocus onClick={onClose} className="label text-mute transition-colors hover:text-paper">
                Close ×
              </button>
            </div>
          </div>
          <ol className="mx-auto max-w-[1440px] px-5 pb-24 sm:px-8">
            {rows.map(({ item, group }, idx) => (
              <m.li
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE, delay: Math.min(idx * 0.012, 0.3) }}
              >
                <button
                  onClick={() => onOpen(item)}
                  onMouseEnter={() => setHover(item)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(null)}
                  className="group grid w-full grid-cols-[3rem_1fr_auto] items-baseline gap-3 border-b border-line py-3.5 text-left sm:grid-cols-[4rem_1fr_14rem_6rem] sm:py-4"
                >
                  <span className="label text-faint">{pad(numbered.get(item.id) ?? idx + 1, 3)}</span>
                  <span className="text-[15px] text-mute transition-colors duration-150 group-hover:text-paper sm:text-lg">
                    {item.title}
                  </span>
                  <span className="label hidden truncate text-faint sm:block">{group}</span>
                  <span className="label text-right text-faint">{PLATFORM_LABEL[item.platform]}</span>
                </button>
              </m.li>
            ))}
          </ol>
          <div
            ref={preview}
            aria-hidden
            className="pointer-events-none fixed top-0 left-0 z-20 hidden w-64 will-change-transform [@media(hover:hover)]:block"
          >
            <AnimatePresence>
              {hover?.thumb && (
                <m.img
                  key={hover.id}
                  src={hover.thumb}
                  alt=""
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.18, ease: EASE }}
                  className="absolute aspect-video w-64 rounded-[3px] object-cover shadow-2xl shadow-black/60"
                />
              )}
            </AnimatePresence>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/* ───────────────────────── Player ───────────────────────── */

function Player({ item, onClose }: { item: Item | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
    };
  }, [item, onClose]);
  const id = item ? youtubeId(item.url) : null;

  return (
    <AnimatePresence>
      {item && id && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.16 } }}
          className="fixed inset-0 z-50 flex flex-col bg-black/95"
          onClick={onClose}
        >
          <div className="flex h-14 shrink-0 items-center justify-between gap-4 px-5 sm:px-8">
            <span className="label truncate text-mute">{item.title}</span>
            <div className="flex shrink-0 items-center gap-6">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="label hidden text-mute transition-colors hover:text-paper sm:inline"
              >
                YouTube ↗
              </a>
              <button autoFocus onClick={onClose} className="label text-mute transition-colors hover:text-paper">
                Close ×
              </button>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center px-4 pb-8 sm:px-10 sm:pb-12">
            <m.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className={`overflow-hidden rounded-[3px] bg-ink-2 ${
                item.vertical ? "aspect-[9/16] h-full max-h-[85dvh]" : "aspect-video w-full max-w-[min(1280px,calc((100dvh-8rem)*16/9))]"
              }`}
            >
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                title={item.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="h-full w-full"
              />
            </m.div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
