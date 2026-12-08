"use client";

import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";
import { Cursor, Rolling, TabWhisper } from "@/components/Ambient";
import EyeButton from "@/components/EyeButton";
import { PLATFORM_LABEL, youtubeId } from "@/lib/media";
import type { Composed, Item, Profile } from "@/lib/types";

const EASE = [0.23, 1, 0.32, 1] as const;
const isPlayable = (i: Item) => i.platform === "youtube" && Boolean(youtubeId(i.url));
const warmPlayer = () => preconnect("https://www.youtube-nocookie.com");

type Props = { profile: Profile; composed: Composed; viewLabel?: string; viewNote?: string };

export default function Portfolio({ profile, composed, viewLabel, viewNote }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const [playing, setPlaying] = useState<Item | null>(null);
  const workRef = useRef<HTMLElement>(null);

  const open = useCallback((item: Item) => {
    if (isPlayable(item)) setPlaying(item);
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
  const photo = profile.showPhoto && profile.photo ? profile.photo : null;

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: EASE }}>
        <Header profile={profile} />
        <Cursor />
        <TabWhisper />

        <main id="top">
          {/* Intro */}
          <section className="relative isolate mx-auto max-w-[1440px] px-5 pt-28 pb-10 sm:px-8 sm:pt-40 sm:pb-16">
            <div className="leak" aria-hidden />
            <div className="flex items-end justify-between gap-8">
              <div className="min-w-0">
                {photo && (
                  <m.img
                    src={photo}
                    alt={profile.name}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="mb-6 size-16 rounded-full object-cover ring-1 ring-line sm:hidden"
                  />
                )}
                <m.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="label text-mute">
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
                  transition={{ duration: 0.55, ease: EASE, delay: 0.04 }}
                  className="mt-4 font-serif text-[clamp(3.1rem,10vw,9.5rem)] leading-[0.9] tracking-[-0.02em] text-balance sm:mt-5"
                >
                  {profile.name}
                  <span className="text-mute italic"> {profile.role}</span>
                </m.h1>
              </div>
              {photo && (
                <m.img
                  src={photo}
                  alt={profile.name}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.08 }}
                  className="hidden aspect-[4/5] w-[clamp(9rem,15vw,15rem)] shrink-0 rounded-[3px] object-cover sm:block"
                />
              )}
            </div>
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-7 flex flex-col gap-6 sm:mt-8 sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <p className="max-w-[46ch] text-[15px] leading-relaxed text-mute text-pretty">{viewNote || profile.intro}</p>
                <p className="label mt-4 text-mute md:hidden">
                  <Rolling />
                </p>
              </div>
              <EyeButton href="#work" />
            </m.div>
          </section>

          {/* Lead piece */}
          {lead && (
            <section className="mx-auto max-w-[1440px] sm:px-8" aria-label="Featured">
              <button
                onClick={() => open(lead)}
                onPointerEnter={warmPlayer}
                data-cursor={isPlayable(lead) ? "Play" : "Open"}
                className="group block w-full text-left"
              >
                {/* The image as it is: full frame, true colour, nothing laid over it. */}
                <div className="frame-lines relative aspect-video overflow-hidden bg-ink-2 sm:rounded-[3px]">
                  {lead.thumb ? (
                    <Img
                      src={hiRes(lead.thumb)}
                      fallback={lead.thumb}
                      eager
                      className="group-hover:scale-[1.015]"
                    />
                  ) : (
                    <Placeholder item={lead} big />
                  )}
                </div>
                <div className="flex items-end justify-between gap-4 px-5 pt-5 sm:px-0 sm:pt-6">
                  <div className="min-w-0">
                    <p className="label text-mute">Featured</p>
                    <p className="mt-2 max-w-[32ch] font-serif text-[1.9rem] leading-[1.05] text-balance sm:text-5xl">{lead.title}</p>
                  </div>
                  <PlayBadge item={lead} large />
                </div>
              </button>
              {restFeatured.length > 0 && (
                <div className="mt-8 grid grid-cols-1 gap-x-4 gap-y-9 px-5 sm:mt-4 sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
                  {restFeatured.map((it) => (
                    <Card key={it.id} item={it} group="Featured" onOpen={open} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Work */}
          <section id="work" ref={workRef} className="mt-16 sm:mt-28">
            <FilterBar
              sections={composed.sections}
              active={filter}
              onPick={pick}
            />
            <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
              <AnimatePresence mode="popLayout" initial={false}>
                {sections.map((s) => (
                  <m.section
                    key={s.id}
                    initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    viewport={{ once: true, margin: "0px 0px -12% 0px" }}
                    transition={{ duration: 0.7, ease: EASE }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    className="border-t border-line pt-5 pb-12 first:border-t-0 sm:pb-14"
                  >
                    <h2 className="mb-5 font-serif text-[1.75rem] leading-none sm:mb-6 sm:text-4xl">{s.title}</h2>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
                      {s.items.map((it) => (
                        <Card key={it.id} item={it} group={s.title} onOpen={open} />
                      ))}
                    </div>
                  </m.section>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </main>

        <footer id="contact" className="border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-16 pb-[max(4rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-24">
            <div>
              <p className="label text-mute">Contact</p>
              <p className="mt-4 font-serif text-[2.6rem] leading-[1.05] sm:text-6xl">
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

        <Player item={playing} onClose={() => setPlaying(null)} />
      </MotionConfig>
    </LazyMotion>
  );
}

/* ───────────────────────── Header ───────────────────────── */

function Header({ profile }: { profile: Profile }) {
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
      <nav className="relative mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:px-8" aria-label="Main">
        <a href="#top" className="label truncate text-paper">
          {profile.name}
          <span className="ml-3 text-faint">{profile.role}</span>
        </a>
        <span className="label pointer-events-none absolute left-1/2 hidden -translate-x-1/2 text-mute md:block">
          <Rolling />
        </span>
        <div className="flex shrink-0 items-center gap-6 sm:gap-8">
          <a href="#work" className="label text-mute transition-colors hover:text-paper">Work</a>
          <a href="#contact" className="label text-mute transition-colors hover:text-paper">Contact</a>
        </div>
      </nav>
    </header>
  );
}

/* ───────────────────────── Filters ───────────────────────── */

function FilterBar({
  sections,
  active,
  onPick,
}: {
  sections: Composed["sections"];
  active: string;
  onPick: (id: string) => void;
}) {
  const chips = [{ id: "all", title: "All" }, ...sections.map((s) => ({ id: s.id, title: s.title }))];
  return (
    <div className="sticky top-14 z-30 mb-6 border-y border-line bg-ink/90 backdrop-blur-md">
      <div
        className="no-scrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-3 py-2.5 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-24px),transparent)] sm:flex-wrap sm:overflow-visible sm:px-6 sm:[mask-image:none]"
        role="tablist"
        aria-label="Filter work"
      >
        {chips.map((c) => {
          const on = c.id === active;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={on}
              onClick={() => onPick(c.id)}
              className={`label relative shrink-0 rounded-full px-3 py-2 transition-colors duration-200 sm:py-1.5 ${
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
              <span className="relative">{c.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Card ───────────────────────── */

function Card({ item, group, onOpen }: { item: Item; group: string; onOpen: (i: Item) => void }) {
  const play = isPlayable(item);
  return (
    <button
      onClick={() => onOpen(item)}
      onPointerEnter={play ? warmPlayer : undefined}
      data-cursor={play ? "Play" : "Open"}
      className="group block w-full text-left"
    >
      <div className="relative aspect-video overflow-hidden rounded-[3px] bg-ink-2">
        {item.thumb ? (
          <Img src={hiRes(item.thumb)} fallback={item.thumb} className="group-hover:scale-[1.03]" />
        ) : (
          <Placeholder item={item} />
        )}
      </div>
      <p className="mt-3 text-[15px] leading-snug text-paper text-pretty transition-colors group-hover:text-white">{item.title}</p>
      <p className="label mt-1.5 text-faint">
        {group} &nbsp;·&nbsp; {PLATFORM_LABEL[item.platform]}
        {play ? "" : " ↗"}
      </p>
    </button>
  );
}

/** Image that fades in once decoded, so thumbnails never pop in. */
/** YouTube's full-resolution still (1280px) instead of the 480px default; the default is the fallback. */
const hiRes = (src: string) => src.replace(/\/hqdefault\.jpg$/, "/maxresdefault.jpg");

function Img({ src, fallback, eager, className = "" }: { src: string; fallback?: string; eager?: boolean; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Largest first: 1280px, then 640px, then the given fallback.
  const step = (img: HTMLImageElement) => {
    if (!fallback) return setLoaded(true);
    if (img.src.includes("/maxresdefault.jpg")) img.src = img.src.replace("/maxresdefault.jpg", "/sddefault.jpg");
    else if (img.src !== fallback) img.src = fallback;
    else setLoaded(true);
  };
  // The image may have finished (or failed) before the page became interactive.
  useEffect(() => {
    const img = ref.current;
    if (!img?.complete) return;
    if (img.naturalWidth > 120) setLoaded(true);
    else step(img);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt=""
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      onLoad={(e) => {
        // YouTube serves a 120px grey placeholder when a size is missing.
        if (fallback && e.currentTarget.naturalWidth <= 120) step(e.currentTarget);
        else setLoaded(true);
      }}
      onError={(e) => step(e.currentTarget)}
      className={`h-full w-full object-cover transition-[transform,opacity,filter] duration-700 ease-[var(--ease-out-quint)] ${
        loaded ? "" : "!opacity-0"
      } ${className}`}
    />
  );
}

function Placeholder({ item, big }: { item: Item; big?: boolean }) {
  return (
    <div className="relative flex h-full w-full items-end bg-[radial-gradient(120%_90%_at_100%_0%,#24221d_0%,#121211_55%)] p-4 transition-colors duration-500 sm:p-5">
      <span className="label absolute top-4 left-4 text-faint sm:top-5 sm:left-5">{PLATFORM_LABEL[item.platform]}</span>
      <p className={`font-serif italic leading-[1.05] text-paper/80 ${big ? "text-4xl sm:text-6xl" : "line-clamp-3 text-2xl"}`}>
        {item.title}
      </p>
    </div>
  );
}

function PlayBadge({ item, large }: { item: Item; large?: boolean }) {
  return (
    <span className={`label inline-flex shrink-0 items-center gap-2 rounded-full bg-paper text-ink ${large ? "px-4 py-2" : "px-3 py-1.5"}`}>
      {isPlayable(item) ? "▶ Play" : "Open ↗"}
    </span>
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
          <div className="flex h-14 shrink-0 items-center justify-between gap-4 px-5 pt-[env(safe-area-inset-top)] sm:px-8">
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
              <button autoFocus onClick={onClose} className="label -mr-2 p-2 text-mute transition-colors hover:text-paper">
                Close ×
              </button>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center px-0 pb-8 sm:px-10 sm:pb-12">
            <m.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className={`overflow-hidden bg-ink-2 sm:rounded-[3px] ${
                item.vertical
                  ? "aspect-[9/16] h-full max-h-[85dvh] max-w-full"
                  : "aspect-video w-full max-w-[min(1280px,calc((100dvh-8rem)*16/9))]"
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
