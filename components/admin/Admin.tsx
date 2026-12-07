"use client";

import { AnimatePresence, Reorder, motion, useDragControls } from "motion/react";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  deleteViewAction,
  logoutAction,
  saveContentAction,
  saveProfileAction,
  saveViewAction,
  syncLinktreeAction,
  uploadPhotoAction,
} from "@/app/admin/actions";
import { PLATFORM_LABEL, platformOf, thumbFor } from "@/lib/media";
import { compose, orderItems } from "@/lib/order";
import { slugError, toSlug } from "@/lib/slug";
import type { Group, Item, Profile, SiteData, View } from "@/lib/types";

const EASE = [0.23, 1, 0.32, 1] as const;
type Tab = "views" | "content" | "profile";

export default function Admin({ initial, storage }: { initial: SiteData; storage: "blob" | "local" | "none" }) {
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<Tab>("views");
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const notify = (text: string, bad?: boolean) => setToast({ text, bad });

  return (
    <div className="min-h-dvh overflow-x-clip pb-32">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-5">
            <a href="/" target="_blank" className="label text-paper">
              <span className="hidden sm:inline">{data.profile.name} </span><span className="text-faint">Admin ↗</span>
            </a>
          </div>
          <nav className="flex items-center gap-1" aria-label="Admin sections">
            {(["views", "content", "profile"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`label relative rounded-full px-3 py-1.5 transition-colors ${tab === t ? "text-ink" : "text-mute hover:text-paper"}`}
              >
                {tab === t && (
                  <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-paper" transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} />
                )}
                <span className="relative">{t === "content" ? "Items" : t}</span>
              </button>
            ))}
            <button onClick={() => logoutAction().then(() => location.reload())} className="label ml-1 px-2 text-faint hover:text-paper sm:ml-3">
              <span className="sm:hidden">Exit</span><span className="hidden sm:inline">Sign out</span>
            </button>
          </nav>
        </div>
      </header>

      {storage !== "blob" && (
        <div className="mx-auto mt-6 max-w-5xl px-5">
          <p className="rounded-md border border-glow/30 bg-glow/5 px-4 py-3 text-[13px] text-glow">
            {storage === "local"
              ? "Development mode: changes are saved to a local file (.data/site.json)."
              : "Storage is not connected. Connect the Vercel Blob store to this project, then redeploy, to save changes."}
          </p>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-5 pt-8">
        {tab === "views" && <ViewsTab data={data} setData={setData} origin={origin} notify={notify} />}
        {tab === "content" && <ContentTab data={data} setData={setData} notify={notify} />}
        {tab === "profile" && <ProfileTab data={data} setData={setData} notify={notify} />}
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2, ease: EASE }}
            className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-[13px] shadow-xl ${
              toast.bad ? "bg-red-400 text-ink" : "bg-paper text-ink"
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type TabProps = {
  data: SiteData;
  setData: React.Dispatch<React.SetStateAction<SiteData>>;
  notify: (t: string, bad?: boolean) => void;
};

/* ═════════════════════════ Views ═════════════════════════ */

function ViewsTab({ data, setData, origin, notify }: TabProps & { origin: string }) {
  const [editing, setEditing] = useState<View | "new" | null>(null);
  const [pending, start] = useTransition();
  const host = origin.replace(/^https?:\/\//, "");

  const copy = async (slug: string) => {
    await navigator.clipboard.writeText(`${origin}/${slug}`);
    notify("Link copied");
  };

  if (editing)
    return (
      <ViewEditor
        data={data}
        view={editing === "new" ? null : editing}
        host={host}
        onCancel={() => setEditing(null)}
        onSaved={(v, originalSlug) => {
          setData((d) => ({
            ...d,
            views: originalSlug ? d.views.map((x) => (x.slug === originalSlug ? v : x)) : [v, ...d.views],
          }));
          setEditing(null);
          navigator.clipboard?.writeText(`${origin}/${v.slug}`).then(
            () => notify(`Saved · ${host}/${v.slug} copied`),
            () => notify("Saved"),
          );
        }}
        notify={notify}
      />
    );

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-none sm:text-5xl">Shareable views</h1>
          <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-mute">
            Each view is the same portfolio arranged for one client: sections and works in your order, highlights on top,
            anything you leave out hidden. Share it as <span className="text-paper">{host || "your-site"}/keyword</span>.
          </p>
        </div>
        <Btn primary onClick={() => setEditing("new")}>New view</Btn>
      </div>

      <div className="mt-8 divide-y divide-line border-y border-line">
        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[15px]">Main site</p>
            <p className="label mt-1 text-faint">{host || "/"} · default order</p>
          </div>
          <a href="/" target="_blank" className="label text-mute hover:text-paper">Open ↗</a>
        </div>
        {data.views.length === 0 && (
          <p className="py-10 text-center text-[14px] text-mute">No views yet. Create one for a client type, like “realestate” or “music”.</p>
        )}
        {data.views.map((v) => {
          const lead = v.groups.map((g) => data.groups.find((x) => x.id === g)?.title).filter(Boolean);
          return (
            <div key={v.slug} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[15px]">{v.label}</p>
                <p className="label mt-1 truncate text-faint">
                  /{v.slug}
                  {lead.length > 0 && <> · {lead.join(" → ")}</>}
                  {v.featured.length > 0 && <> · {v.featured.length} highlighted</>}
                  {(v.hiddenItems?.length ?? 0) + (v.hiddenGroups?.length ?? 0) > 0 && <> · some left out</>}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Btn onClick={() => copy(v.slug)}>Copy link</Btn>
                <a href={`/${v.slug}`} target="_blank" className="label px-2 text-mute hover:text-paper">Open ↗</a>
                <Btn onClick={() => setEditing(v)}>Edit</Btn>
                <Btn
                  danger
                  disabled={pending}
                  onClick={() => {
                    if (!confirm(`Delete the view “${v.label}”? The link /${v.slug} will stop working.`)) return;
                    start(async () => {
                      const r = await deleteViewAction(v.slug);
                      if (!r.ok) return notify(r.error, true);
                      setData((d) => ({ ...d, views: d.views.filter((x) => x.slug !== v.slug) }));
                      notify("View deleted");
                    });
                  }}
                >
                  Delete
                </Btn>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ViewEditor({
  data,
  view,
  host,
  onCancel,
  onSaved,
  notify,
}: {
  data: SiteData;
  view: View | null;
  host: string;
  onCancel: () => void;
  onSaved: (v: View, originalSlug?: string) => void;
  notify: (t: string, bad?: boolean) => void;
}) {
  const initialOrder = useMemo(() => {
    const lead = (view?.groups ?? []).filter((g) => data.groups.some((x) => x.id === g));
    return [...lead, ...data.groups.map((g) => g.id).filter((id) => !lead.includes(id))];
  }, [data.groups, view]);
  const [label, setLabel] = useState(view?.label ?? "");
  const [slug, setSlug] = useState(view?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(view));
  const [note, setNote] = useState(view?.note ?? "");
  const [order, setOrder] = useState<string[]>(initialOrder);
  const [featured, setFeatured] = useState<string[]>(view?.featured ?? []);
  const [itemOrder, setItemOrder] = useState<Record<string, string[]>>(view?.itemOrder ?? {});
  const [hiddenItems, setHiddenItems] = useState<string[]>(view?.hiddenItems ?? []);
  const [hiddenGroups, setHiddenGroups] = useState<string[]>(view?.hiddenGroups ?? []);
  const [step, setStep] = useState<"sections" | "pin" | "preview">("sections");
  const [pending, start] = useTransition();

  const effSlug = slugTouched ? toSlug(slug) : toSlug(label);
  const err = effSlug ? slugError(effSlug) : null;
  const taken = data.views.some((v) => v.slug === effSlug && v.slug !== view?.slug);
  const composed = useMemo(
    () => compose(data, { groups: order, featured, itemOrder, hiddenItems, hiddenGroups }),
    [data, order, featured, itemOrder, hiddenItems, hiddenGroups],
  );

  const save = () =>
    start(async () => {
      const r = await saveViewAction({
        originalSlug: view?.slug,
        slug: effSlug,
        label,
        note,
        groups: order,
        featured,
        itemOrder,
        hiddenItems,
        hiddenGroups,
      });
      if (!r.ok) return notify(r.error, true);
      onSaved(r.data!, view?.slug);
    });

  const togglePin = (id: string) =>
    setFeatured((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <section>
      <button onClick={onCancel} className="label -ml-1 p-1 text-mute hover:text-paper">← All views</button>
      <h1 className="mt-3 font-serif text-4xl leading-none sm:text-5xl">{view ? "Edit view" : "New view"}</h1>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Field label="Name" hint="Shown on the page as “Selected for …”">
          <Input value={label} onChange={setLabel} placeholder="Real estate clients" autoFocus={!view} />
        </Field>
        <Field
          label="Link keyword"
          hint={err ?? (taken ? "Already used by another view" : `${host}/${effSlug || "keyword"}`)}
          bad={Boolean(err || taken)}
        >
          <Input
            value={slugTouched ? slug : toSlug(label)}
            onChange={(v) => {
              setSlugTouched(true);
              setSlug(v.toLowerCase().replace(/\s+/g, "-"));
            }}
            placeholder="realestate"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Intro line (optional)" hint="Replaces the intro text on this view only">
            <Input value={note} onChange={setNote} placeholder="Walkthroughs and interior films for premium homes." />
          </Field>
        </div>
      </div>

      <div className="sticky top-14 z-20 -mx-5 mt-8 border-b border-line bg-ink/90 px-5 py-2.5 backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
        <div className="flex gap-1">
          {(
            [
              ["sections", "1 · Arrange"],
              ["pin", `2 · Highlight${featured.length ? ` (${featured.length})` : ""}`],
              ["preview", "Preview"],
            ] as const
          ).map(([k, t]) => (
            <button
              key={k}
              onClick={() => setStep(k)}
              className={`label relative whitespace-nowrap rounded-full px-3.5 py-2 transition-colors ${k === "preview" ? "lg:hidden" : ""} ${
                step === k ? "text-ink" : "text-mute hover:text-paper"
              }`}
            >
              {step === k && (
                <motion.span layoutId="step" className="absolute inset-0 rounded-full bg-paper" transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} />
              )}
              <span className="relative">{t}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className={`min-w-0 ${step === "preview" ? "hidden lg:block" : ""}`}>
          {step !== "pin" ? (
            <Arrange
              data={data}
              order={order}
              setOrder={setOrder}
              itemOrder={itemOrder}
              setItemOrder={setItemOrder}
              hiddenItems={hiddenItems}
              setHiddenItems={setHiddenItems}
              hiddenGroups={hiddenGroups}
              setHiddenGroups={setHiddenGroups}
              onReset={() => {
                setOrder(data.groups.map((g) => g.id));
                setItemOrder({});
                setHiddenItems([]);
                setHiddenGroups([]);
              }}
            />
          ) : (
            <PinGrid data={data} featured={featured} setFeatured={setFeatured} toggle={togglePin} />
          )}
        </div>
        <div className={`min-w-0 ${step === "preview" ? "" : "hidden lg:block"}`}>
          <div className="lg:sticky lg:top-20">
            <PreviewPanel composed={composed} name={data.profile.name} label={label} />
          </div>
        </div>
      </div>

      <SaveBar>
        <span className="label hidden truncate text-faint sm:inline">{host}/{effSlug || "keyword"}</span>
        <div className="ml-auto flex gap-2">
          <Btn onClick={onCancel}>Cancel</Btn>
          <Btn primary disabled={pending || !effSlug || Boolean(err) || taken} onClick={save}>
            {pending ? "Saving…" : "Save & copy link"}
          </Btn>
        </div>
      </SaveBar>
    </section>
  );
}

function Arrange({
  data,
  order,
  setOrder,
  itemOrder,
  setItemOrder,
  hiddenItems,
  setHiddenItems,
  hiddenGroups,
  setHiddenGroups,
  onReset,
}: {
  data: SiteData;
  order: string[];
  setOrder: (v: string[]) => void;
  itemOrder: Record<string, string[]>;
  setItemOrder: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  hiddenItems: string[];
  setHiddenItems: React.Dispatch<React.SetStateAction<string[]>>;
  hiddenGroups: string[];
  setHiddenGroups: React.Dispatch<React.SetStateAction<string[]>>;
  onReset: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const byId = new Map(data.groups.map((g) => [g.id, g]));
  const itemsOf = (gid: string) =>
    orderItems(
      data.items.filter((i) => i.groupId === gid && !i.hidden),
      itemOrder[gid],
    );
  const move = (id: string, to: number) => {
    const next = order.filter((x) => x !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    setOrder(next);
  };
  const moveItem = (gid: string, ids: string[], id: string, to: number) => {
    const next = ids.filter((x) => x !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    setItemOrder((o) => ({ ...o, [gid]: next }));
  };
  const flip = (set: React.Dispatch<React.SetStateAction<string[]>>, id: string) =>
    set((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const changed =
    order.join() !== data.groups.map((g) => g.id).join() ||
    Object.keys(itemOrder).length > 0 ||
    hiddenItems.length > 0 ||
    hiddenGroups.length > 0;

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <p className="text-[13px] leading-relaxed text-mute">
          Move sections with <span className="text-paper">Top</span>, the arrows or the handle. Tap a section to reorder
          its works. The <span className="text-paper">eye</span> shows or leaves out a section or a single work.
        </p>
        {changed && (
          <button onClick={onReset} className="label shrink-0 text-faint hover:text-paper">Reset</button>
        )}
      </div>
      <Reorder.Group axis="y" values={order} onReorder={setOrder} className="mt-4 flex flex-col gap-1.5">
        {order.map((id, idx) => {
          const g = byId.get(id);
          if (!g) return null;
          const its = itemsOf(id);
          if (!its.length) return null;
          const off = hiddenGroups.includes(id);
          const shown = its.filter((i) => !hiddenItems.includes(i.id));
          const isOpen = open === id && !off;
          return (
            <DragRow key={id} value={id} column>
              <div className="flex w-full min-w-0 items-center gap-2">
                <button
                  onClick={() => !off && setOpen(isOpen ? null : id)}
                  aria-expanded={isOpen}
                  className={`min-w-0 flex-1 text-left transition-opacity ${off ? "opacity-35" : ""}`}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={`truncate text-[14px] ${off ? "line-through" : ""}`}>{g.title}</span>
                    {!off && (
                      <span className={`text-[10px] text-faint transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} aria-hidden>
                        ▾
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 flex items-center gap-1 overflow-hidden">
                    {shown.slice(0, 4).map((i, k) => (
                      <MiniThumb key={i.id} item={i} className={`w-9 sm:w-12 ${k === 3 ? "hidden sm:flex" : ""}`} />
                    ))}
                    {shown.length < its.length && !off && (
                      <span className="label ml-1 text-faint">{its.length - shown.length} left out</span>
                    )}
                  </span>
                </button>
                <div className="flex shrink-0 items-center">
                  {idx > 0 && !off && (
                    <button
                      onClick={() => move(id, 0)}
                      aria-label="Move to top"
                      className="label mr-0.5 rounded-full border border-line px-2.5 py-1.5 text-mute transition-colors hover:border-paper/30 hover:text-paper active:scale-[0.97]"
                    >
                      Top
                    </button>
                  )}
                  <span className="hidden sm:contents">
                    <IconBtn label="Move up" onClick={() => move(id, idx - 1)} disabled={idx === 0}>↑</IconBtn>
                    <IconBtn label="Move down" onClick={() => move(id, idx + 1)} disabled={idx === order.length - 1}>↓</IconBtn>
                  </span>
                  <EyeToggle on={!off} onClick={() => flip(setHiddenGroups, id)} what="section" />
                </div>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="w-full overflow-hidden"
                  >
                    <Reorder.Group
                      axis="y"
                      values={its.map((i) => i.id)}
                      onReorder={(ids) => setItemOrder((o) => ({ ...o, [id]: ids }))}
                      className="flex flex-col gap-1 pt-2 pb-0.5"
                    >
                      {its.map((it, k) => {
                        const ids = its.map((i) => i.id);
                        const gone = hiddenItems.includes(it.id);
                        return (
                          <DragRow key={it.id} value={it.id} inner>
                            <span className={`flex min-w-0 flex-1 items-center gap-2.5 transition-opacity ${gone ? "opacity-35" : ""}`}>
                              <MiniThumb item={it} className="w-12 sm:w-14" />
                              <span className={`line-clamp-2 min-w-0 text-[12.5px] leading-snug ${gone ? "line-through" : ""}`}>{it.title}</span>
                            </span>
                            <span className="flex shrink-0 items-center">
                              <IconBtn label="Move up" onClick={() => moveItem(id, ids, it.id, k - 1)} disabled={k === 0}>↑</IconBtn>
                              <IconBtn label="Move down" onClick={() => moveItem(id, ids, it.id, k + 1)} disabled={k === ids.length - 1}>↓</IconBtn>
                              <EyeToggle on={!gone} onClick={() => flip(setHiddenItems, it.id)} what="work" />
                            </span>
                          </DragRow>
                        );
                      })}
                    </Reorder.Group>
                  </motion.div>
                )}
              </AnimatePresence>
            </DragRow>
          );
        })}
      </Reorder.Group>
    </div>
  );
}

/** Show or leave out a section or work in this view. */
function EyeToggle({ on, onClick, what }: { on: boolean; onClick: () => void; what: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={!on}
      aria-label={on ? `Leave this ${what} out` : `Show this ${what}`}
      title={on ? `Leave this ${what} out` : `Show this ${what}`}
      className={`flex h-7 w-8 shrink-0 items-center justify-center rounded transition-colors hover:bg-ink-3 ${on ? "text-mute hover:text-paper" : "text-faint"}`}
    >
      <svg viewBox="0 0 20 12" width="17" height="11" className="overflow-visible" aria-hidden>
        <path d="M1 6 Q 10 -2.6 19 6 Q 10 14.6 1 6 Z" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        {on ? <circle cx="10" cy="6" r="2.4" fill="currentColor" /> : <path d="M2 11 L18 1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

function PinGrid({
  data,
  featured,
  setFeatured,
  toggle,
}: {
  data: SiteData;
  featured: string[];
  setFeatured: (v: string[]) => void;
  toggle: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const byId = new Map(data.items.map((i) => [i.id, i]));
  const match = (i: Item) => !i.hidden && (!q || i.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <p className="text-[13px] leading-relaxed text-mute">
        Highlights sit at the very top of this link, above every section. The first one is the large banner, the
        rest form a row under it. Tap a work to add or remove it.
      </p>

      <Reorder.Group axis="y" values={featured} onReorder={setFeatured} className="mt-4 flex flex-col gap-1.5">
        {featured.length === 0 && (
          <li className="rounded-md border border-dashed border-line px-4 py-5 text-center text-[13px] text-faint">
            No highlights yet. The main site&rsquo;s featured work is used.
          </li>
        )}
        {featured.map((id, idx) => {
          const it = byId.get(id);
          if (!it) return null;
          return (
            <DragRow key={id} value={id}>
              <span className="label w-6 shrink-0 text-glow">{String(idx + 1).padStart(2, "0")}</span>
              <MiniThumb item={it} className="w-16" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px]">{it.title}</span>
                <span className="label block text-faint">{idx === 0 ? "Large banner" : "Row under the banner"}</span>
              </span>
              {idx > 0 && (
                <button
                  onClick={() => setFeatured([id, ...featured.filter((x) => x !== id)])}
                  className="label mr-1 hidden rounded-full border border-line px-2.5 py-1.5 text-mute hover:text-paper sm:inline"
                >
                  Make lead
                </button>
              )}
              <IconBtn label="Remove highlight" onClick={() => toggle(id)}>×</IconBtn>
            </DragRow>
          );
        })}
      </Reorder.Group>

      <div className="mt-8 flex items-center justify-between gap-3">
        <p className="label text-faint">All works</p>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search…"
          className="h-9 w-44 rounded-md border border-line bg-ink-2 px-2.5 text-[13px] outline-none focus:border-paper/30"
        />
      </div>
      <div className="mt-3 flex flex-col gap-6">
        {data.groups.map((g) => {
          const its = data.items.filter((i) => i.groupId === g.id && match(i));
          if (!its.length) return null;
          return (
            <div key={g.id}>
              <p className="mb-2 text-[13px] text-mute">{g.title}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                {its.map((i) => {
                  const n = featured.indexOf(i.id);
                  const on = n >= 0;
                  return (
                    <button
                      key={i.id}
                      onClick={() => toggle(i.id)}
                      aria-pressed={on}
                      title={i.title}
                      className="group min-w-0 text-left"
                    >
                      <div
                        className={`relative overflow-hidden rounded-[3px] ring-offset-2 ring-offset-ink transition-[box-shadow,transform] duration-150 active:scale-[0.97] ${
                          on ? "ring-2 ring-glow" : "ring-0"
                        }`}
                      >
                        <MiniThumb item={i} className="w-full" />
                        {on && (
                          <span className="label absolute top-1 left-1 rounded-full bg-glow px-1.5 py-0.5 text-ink">{n + 1}</span>
                        )}
                      </div>
                      <p className={`mt-1 line-clamp-2 text-[11px] leading-tight ${on ? "text-paper" : "text-faint group-hover:text-mute"}`}>
                        {i.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Miniature of the finished page, with index numbers (only shown here, never on the public site). */
function PreviewPanel({ composed, name, label }: { composed: ReturnType<typeof compose>; name: string; label: string }) {
  const [lead, ...rest] = composed.featured;
  let n = 0;
  const num = () => String(++n).padStart(3, "0");
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="label text-paper">Preview</span>
        <span className="label text-faint">{composed.total} works</span>
      </div>
      <div className="max-h-[70dvh] overflow-y-auto px-4 pt-4 pb-6 lg:max-h-[calc(100dvh-11rem)]">
        <p className="label text-[9px] text-mute">
          <span className="text-glow">●</span> Selected for {label || "…"}
        </p>
        <p className="mt-1 font-serif text-2xl leading-none">{name}</p>
        {lead && (
          <div className="mt-4">
            <div className="relative">
              <MiniThumb item={lead} className="w-full" />
              <span className="label absolute top-1.5 left-1.5 rounded bg-ink/80 px-1 text-[9px] text-glow">{num()}</span>
            </div>
            <p className="mt-1 truncate text-[11px] text-mute">{lead.title}</p>
            {rest.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {rest.map((i) => (
                  <PreviewTile key={i.id} item={i} n={num()} />
                ))}
              </div>
            )}
          </div>
        )}
        <AnimatePresence initial={false}>
          {composed.sections.map((s) => (
            <motion.div key={s.id} layout="position" transition={{ duration: 0.25, ease: EASE }} className="mt-5">
              <p className="font-serif text-[15px] leading-none">{s.title}</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {s.items.map((i) => (
                  <PreviewTile key={i.id} item={i} n={num()} />
                ))}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PreviewTile({ item, n }: { item: Item; n: string }) {
  return (
    <div className="relative" title={item.title}>
      <MiniThumb item={item} className="w-full" />
      <span className="label absolute top-1 left-1 rounded bg-ink/80 px-1 text-[8px] text-faint">{n}</span>
    </div>
  );
}

function MiniThumb({ item, className = "" }: { item: Item; className?: string }) {
  return item.thumb ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.thumb} alt="" loading="lazy" decoding="async" className={`aspect-video shrink-0 rounded-[2px] bg-ink-3 object-cover ${className}`} />
  ) : (
    <span
      className={`flex aspect-video shrink-0 items-end overflow-hidden rounded-[2px] bg-[radial-gradient(120%_90%_at_100%_0%,#2a2721_0%,#151514_60%)] p-1 ${className}`}
    >
      <span className="line-clamp-2 font-serif text-[9px] leading-[1.05] text-paper/70 italic">{item.title}</span>
    </span>
  );
}

type Opt = { id: string; title: string; meta?: string; thumb?: string | null };

function PickList({
  title,
  help,
  chosen,
  setChosen,
  options,
  searchable,
}: {
  title: string;
  help: string;
  chosen: string[];
  setChosen: (v: string[]) => void;
  options: Opt[];
  searchable?: boolean;
}) {
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const rest = options.filter(
    (o) => !chosen.includes(o.id) && (!q || `${o.title} ${o.meta}`.toLowerCase().includes(q.toLowerCase())),
  );
  const move = (id: string, d: -1 | 1) => {
    const i = chosen.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= chosen.length) return;
    const next = [...chosen];
    [next[i], next[j]] = [next[j], next[i]];
    setChosen(next);
  };

  return (
    <div>
      <h2 className="text-[15px] font-medium">{title}</h2>
      <p className="mt-1 text-[13px] text-mute">{help}</p>

      <Reorder.Group axis="y" values={chosen} onReorder={setChosen} className="mt-4 flex flex-col gap-1.5">
        {chosen.length === 0 && (
          <li className="rounded-md border border-dashed border-line px-4 py-5 text-center text-[13px] text-faint">
            Nothing chosen. Default order is used.
          </li>
        )}
        {chosen.map((id, idx) => {
          const o = byId.get(id);
          if (!o) return null;
          return (
            <DragRow key={id} value={id}>
              <span className="label w-6 shrink-0 text-glow">{String(idx + 1).padStart(2, "0")}</span>
              {o.thumb !== undefined && <Thumb src={o.thumb} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px]">{o.title}</span>
                {o.meta && <span className="label block truncate text-faint">{o.meta}</span>}
              </span>
              <IconBtn label="Move up" onClick={() => move(id, -1)} disabled={idx === 0}>↑</IconBtn>
              <IconBtn label="Move down" onClick={() => move(id, 1)} disabled={idx === chosen.length - 1}>↓</IconBtn>
              <IconBtn label="Remove" onClick={() => setChosen(chosen.filter((x) => x !== id))}>×</IconBtn>
            </DragRow>
          );
        })}
      </Reorder.Group>

      <div className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <p className="label text-faint">Add</p>
          {searchable && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search works…"
              className="h-8 w-48 rounded-md border border-line bg-ink-2 px-2.5 text-[13px] outline-none focus:border-paper/30"
            />
          )}
        </div>
        <div className="mt-2 flex max-h-80 flex-col overflow-y-auto rounded-md border border-line">
          {rest.length === 0 && <p className="px-3 py-4 text-[13px] text-faint">Nothing left to add.</p>}
          {rest.map((o) => (
            <button
              key={o.id}
              onClick={() => setChosen([...chosen, o.id])}
              className="group flex items-center gap-3 border-b border-line px-3 py-2 text-left last:border-b-0 hover:bg-ink-2"
            >
              {o.thumb !== undefined && <Thumb src={o.thumb} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] text-mute group-hover:text-paper">{o.title}</span>
                {o.meta && <span className="label block truncate text-faint">{o.meta}</span>}
              </span>
              <span className="label text-faint group-hover:text-glow">+ Add</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════ Items ═════════════════════════ */

function ContentTab({ data, setData, notify }: TabProps) {
  const [groups, setGroups] = useState<Group[]>(data.groups);
  const [items, setItems] = useState<Item[]>(data.items);
  const [featured, setFeatured] = useState<string[]>(data.home.featured);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const [syncing, startSync] = useTransition();
  const [syncResult, setSyncResult] = useState<{ addedItems: string[]; addedGroups: string[]; missing: string[] } | null>(null);

  const dirty =
    JSON.stringify(groups) !== JSON.stringify(data.groups) ||
    JSON.stringify(items) !== JSON.stringify(data.items) ||
    JSON.stringify(featured) !== JSON.stringify(data.home.featured);

  const groupIds = groups.map((g) => g.id);
  const setGroupOrder = (ids: string[]) => setGroups(ids.map((id) => groups.find((g) => g.id === id)!));
  const patchItem = (id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const itemsOf = (gid: string) => items.filter((i) => i.groupId === gid);
  const setItemOrder = (gid: string, ids: string[]) =>
    setItems((xs) => {
      const others = xs.filter((x) => x.groupId !== gid);
      const mine = ids.map((id) => xs.find((x) => x.id === id)!);
      return [...others, ...mine];
    });

  const save = () =>
    start(async () => {
      const r = await saveContentAction({ groups, items, featured });
      if (!r.ok) return notify(r.error, true);
      setData((d) => ({ ...d, groups, items, home: { featured } }));
      notify("Saved");
    });

  const sync = () =>
    startSync(async () => {
      if (dirty) return notify("Save or discard your changes before syncing", true);
      const r = await syncLinktreeAction();
      if (!r.ok) return notify(r.error, true);
      setSyncResult(r.data!);
      if (r.data!.addedItems.length || r.data!.addedGroups.length) location.reload();
      else notify("Already up to date");
    });

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-4xl leading-none sm:text-5xl">Items</h1>
          <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-mute">
            The default order of the main site. Drag sections and works, rename anything, hide works you don&rsquo;t want
            shown. Syncing adds new Linktree links without touching your edits.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Btn onClick={sync} disabled={syncing}>{syncing ? "Syncing…" : "Sync from Linktree"}</Btn>
          <Btn onClick={() => setAdding(true)}>Add work</Btn>
        </div>
      </div>

      {syncResult && (
        <div className="mt-6 rounded-md border border-line bg-ink-2 px-4 py-3 text-[13px] text-mute">
          <p>
            Linktree sync: {syncResult.addedItems.length} new works, {syncResult.addedGroups.length} new sections.
          </p>
          {syncResult.missing.length > 0 && (
            <p className="mt-1">
              No longer on Linktree (kept here, hide them if you like): {syncResult.missing.join(", ")}
            </p>
          )}
        </div>
      )}

      <AnimatePresence>
        {adding && (
          <AddItem
            groups={groups}
            onCancel={() => setAdding(false)}
            onAdd={(it) => {
              setItems((xs) => [...xs, it]);
              setOpen(it.groupId);
              setAdding(false);
            }}
            onAddGroup={(g) => setGroups((gs) => [...gs, g])}
          />
        )}
      </AnimatePresence>

      <div className="mt-8">
        <PickList
          title="Featured on the main site"
          help="Shown at the top of the main site. The first one is the large banner."
          chosen={featured}
          setChosen={setFeatured}
          searchable
          options={items
            .filter((i) => !i.hidden)
            .map((i) => ({ id: i.id, title: i.title, meta: groups.find((g) => g.id === i.groupId)?.title ?? "", thumb: i.thumb }))}
        />
      </div>

      <h2 className="mt-12 text-[15px] font-medium">Sections</h2>
      <p className="mt-1 text-[13px] text-mute">Drag the handle to reorder. Click a section to edit its works.</p>
      <Reorder.Group axis="y" values={groupIds} onReorder={setGroupOrder} className="mt-4 flex flex-col gap-1.5">
        {groups.map((g) => {
          const its = itemsOf(g.id);
          const isOpen = open === g.id;
          return (
            <DragRow key={g.id} value={g.id} column>
              <div className="flex w-full items-center gap-3">
                <input
                  value={g.title}
                  onChange={(e) => setGroups((gs) => gs.map((x) => (x.id === g.id ? { ...x, title: e.target.value } : x)))}
                  aria-label="Section name"
                  className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-[15px] outline-none hover:bg-ink-3 focus:bg-ink-3"
                />
                <span className="label shrink-0 text-faint">{its.length} works</span>
                <button onClick={() => setOpen(isOpen ? null : g.id)} className="label shrink-0 px-2 text-mute hover:text-paper">
                  {isOpen ? "Close" : "Edit works"}
                </button>
                {its.length === 0 && (
                  <IconBtn label="Delete section" onClick={() => setGroups((gs) => gs.filter((x) => x.id !== g.id))}>×</IconBtn>
                )}
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="w-full overflow-hidden"
                  >
                    <Reorder.Group
                      axis="y"
                      values={its.map((i) => i.id)}
                      onReorder={(ids) => setItemOrder(g.id, ids)}
                      className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3"
                    >
                      {its.map((it) => (
                        <ItemRow
                          key={it.id}
                          item={it}
                          groups={groups}
                          onChange={(p) => patchItem(it.id, p)}
                          onDelete={() => {
                            if (!confirm(`Delete “${it.title}”?${it.source === "linktree" ? " A future Linktree sync will add it back. Hiding keeps it out for good." : ""}`)) return;
                            setItems((xs) => xs.filter((x) => x.id !== it.id));
                            setFeatured((f) => f.filter((x) => x !== it.id));
                          }}
                        />
                      ))}
                    </Reorder.Group>
                  </motion.div>
                )}
              </AnimatePresence>
            </DragRow>
          );
        })}
      </Reorder.Group>

      <AnimatePresence>
        {dirty && (
          <SaveBar animated>
            <span className="text-[13px] text-mute">Unsaved changes</span>
            <div className="flex gap-2">
              <Btn
                onClick={() => {
                  setGroups(data.groups);
                  setItems(data.items);
                  setFeatured(data.home.featured);
                }}
              >
                Discard
              </Btn>
              <Btn primary onClick={save} disabled={pending}>{pending ? "Saving…" : "Save changes"}</Btn>
            </div>
          </SaveBar>
        )}
      </AnimatePresence>
    </section>
  );
}

function ItemRow({
  item,
  groups,
  onChange,
  onDelete,
}: {
  item: Item;
  groups: Group[];
  onChange: (p: Partial<Item>) => void;
  onDelete: () => void;
}) {
  const [more, setMore] = useState(false);
  return (
    <DragRow value={item.id} column inner>
      <div className={`flex w-full items-center gap-3 ${item.hidden ? "opacity-45" : ""}`}>
        <Thumb src={item.thumb} />
        <input
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          aria-label="Title"
          className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-[14px] outline-none hover:bg-ink-3 focus:bg-ink-3"
        />
        <span className="label hidden shrink-0 text-faint sm:inline">{PLATFORM_LABEL[item.platform]}</span>
        <button
          onClick={() => onChange({ hidden: !item.hidden })}
          className={`label shrink-0 px-1.5 ${item.hidden ? "text-glow" : "text-faint hover:text-paper"}`}
        >
          {item.hidden ? "Hidden" : "Hide"}
        </button>
        <button onClick={() => setMore((m) => !m)} className="label shrink-0 px-1.5 text-faint hover:text-paper">
          {more ? "Less" : "More"}
        </button>
      </div>
      {more && (
        <div className="mt-3 grid w-full gap-3 pl-1 sm:grid-cols-2">
          <Field label="Link">
            <Input
              value={item.url}
              onChange={(v) => onChange({ url: v, platform: platformOf(v), vertical: v.includes("/shorts/"), thumb: item.thumb && !item.thumb.includes("i.ytimg.com") ? item.thumb : thumbFor(v) })}
            />
          </Field>
          <Field label="Thumbnail image URL" hint="Optional. YouTube thumbnails are automatic.">
            <Input value={item.thumb ?? ""} onChange={(v) => onChange({ thumb: v || null })} placeholder="https://…" />
          </Field>
          <Field label="Section">
            <select
              value={item.groupId}
              onChange={(e) => onChange({ groupId: e.target.value })}
              className="h-10 w-full rounded-md border border-line bg-ink-2 px-2.5 text-[14px] outline-none focus:border-paper/30"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.title}</option>
              ))}
            </select>
          </Field>
          <div className="flex items-end justify-between gap-2">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="label pb-3 text-mute hover:text-paper">Open link ↗</a>
            <Btn danger onClick={onDelete}>Delete</Btn>
          </div>
        </div>
      )}
    </DragRow>
  );
}

function AddItem({
  groups,
  onAdd,
  onAddGroup,
  onCancel,
}: {
  groups: Group[];
  onAdd: (i: Item) => void;
  onAddGroup: (g: Group) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  const [newGroup, setNewGroup] = useState("");
  const valid = /^https?:\/\/\S+$/.test(url.trim()) && (groupId !== "__new" || newGroup.trim());

  const submit = () => {
    let gid = groupId;
    if (groupId === "__new") {
      gid = `g${Date.now().toString(36)}`;
      onAddGroup({ id: gid, title: newGroup.trim(), ltId: null });
    }
    const u = url.trim();
    onAdd({
      id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || "Untitled",
      url: u,
      groupId: gid,
      platform: platformOf(u),
      thumb: thumbFor(u),
      vertical: u.includes("/shorts/"),
      hidden: false,
      source: "manual",
      ltId: null,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="mt-6 rounded-lg border border-line bg-ink-2 p-5"
    >
      <p className="text-[15px] font-medium">Add a work</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Title"><Input value={title} onChange={setTitle} autoFocus placeholder="Brand film for…" /></Field>
        <Field label="Link" hint="YouTube, Instagram, ETV Win or any URL"><Input value={url} onChange={setUrl} placeholder="https://youtu.be/…" /></Field>
        <Field label="Section">
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="h-10 w-full rounded-md border border-line bg-ink px-2.5 text-[14px] outline-none focus:border-paper/30"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
            <option value="__new">+ New section…</option>
          </select>
        </Field>
        {groupId === "__new" && (
          <Field label="New section name"><Input value={newGroup} onChange={setNewGroup} placeholder="Documentary" /></Field>
        )}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={onCancel}>Cancel</Btn>
        <Btn primary disabled={!valid} onClick={submit}>Add</Btn>
      </div>
    </motion.div>
  );
}

/* ═════════════════════════ Profile ═════════════════════════ */

function ProfileTab({ data, setData, notify }: TabProps) {
  const [p, setP] = useState<Profile>(data.profile);
  const [pending, start] = useTransition();
  const [uploading, startUpload] = useTransition();
  const set = (k: keyof Profile) => (v: string) => setP((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(p) !== JSON.stringify(data.profile);

  const upload = (file: File) =>
    startUpload(async () => {
      try {
        const blob = await resizeImage(file, 1200);
        const form = new FormData();
        form.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
        const r = await uploadPhotoAction(form);
        if (!r.ok) return notify(r.error, true);
        setP((x) => ({ ...x, photo: r.data!, showPhoto: true }));
        notify("Photo uploaded. Save to publish it.");
      } catch {
        notify("Could not read that image", true);
      }
    });

  return (
    <section className="max-w-2xl">
      <h1 className="font-serif text-4xl leading-none sm:text-5xl">Site details</h1>
      <p className="mt-3 text-[14px] text-mute">Shown in the header, title and footer of every page and view.</p>

      <div className="mt-8 rounded-lg border border-line bg-ink-2 p-4 sm:p-5">
        <div className="flex items-center gap-4">
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photo} alt="" className="aspect-[4/5] w-20 shrink-0 rounded-[3px] object-cover" />
          ) : (
            <span className="flex aspect-[4/5] w-20 shrink-0 items-center justify-center rounded-[3px] bg-ink-3 text-[11px] text-faint">
              No photo
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[15px]">Your photo</p>
            <p className="mt-1 text-[13px] text-mute">Shown next to your name on the main site and every view.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-line px-3.5 text-[13px] font-medium transition-colors hover:bg-ink-3">
                {uploading ? "Uploading…" : p.photo ? "Replace" : "Upload photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f);
                    e.target.value = "";
                  }}
                />
              </label>
              {data.profile.avatar && p.photo !== data.profile.avatar && (
                <Btn onClick={() => setP((x) => ({ ...x, photo: data.profile.avatar, showPhoto: true }))}>Use Linktree photo</Btn>
              )}
              {p.photo && (
                <Btn danger onClick={() => setP((x) => ({ ...x, photo: null, showPhoto: false }))}>Remove</Btn>
              )}
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4">
          <span className="text-[14px]">Show my photo on the site</span>
          <Switch
            checked={Boolean(p.showPhoto && p.photo)}
            disabled={!p.photo}
            onChange={(v) => setP((x) => ({ ...x, showPhoto: v }))}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Name"><Input value={p.name} onChange={set("name")} placeholder="Mourya Ila" /></Field>
        <Field label="Role"><Input value={p.role} onChange={set("role")} placeholder="DOP" /></Field>
        <div className="sm:col-span-2">
          <Field label="Intro"><Input value={p.intro ?? ""} onChange={set("intro")} /></Field>
        </div>
        <Field label="Instagram URL"><Input value={p.instagram ?? ""} onChange={set("instagram")} placeholder="https://instagram.com/…" /></Field>
        <Field label="Linktree URL" hint="Used by “Sync from Linktree”"><Input value={p.linktree ?? ""} onChange={set("linktree")} /></Field>
      </div>

      <AnimatePresence>
        {dirty && (
          <SaveBar animated>
            <span className="text-[13px] text-mute">Unsaved changes</span>
            <div className="flex gap-2">
              <Btn onClick={() => setP(data.profile)}>Discard</Btn>
              <Btn
                primary
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await saveProfileAction(p);
                    if (!r.ok) return notify(r.error, true);
                    setData((d) => ({ ...d, profile: p }));
                    notify("Saved");
                  })
                }
              >
                {pending ? "Saving…" : "Save"}
              </Btn>
            </div>
          </SaveBar>
        )}
      </AnimatePresence>
    </section>
  );
}

/** Downscale on the device before upload: keeps uploads small and pages fast. */
async function resizeImage(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.86));
}

function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40 ${checked ? "bg-glow" : "bg-ink-3"}`}
    >
      <motion.span
        animate={{ x: checked ? 18 : 2 }}
        transition={{ type: "spring", duration: 0.3, bounce: 0.15 }}
        className="absolute top-0.5 left-0 block size-5 rounded-full bg-paper shadow"
      />
    </button>
  );
}

/* ═════════════════════════ Primitives ═════════════════════════ */

function DragRow({
  value,
  children,
  column,
  inner,
}: {
  value: string;
  children: React.ReactNode;
  column?: boolean;
  inner?: boolean;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={value}
      dragListener={false}
      dragControls={controls}
      transition={{ duration: 0.2, ease: EASE }}
      whileDrag={{ scale: 1.01, boxShadow: "0 12px 32px rgba(0,0,0,.5)" }}
      className={`relative flex gap-3 rounded-md border border-line ${inner ? "bg-ink" : "bg-ink-2"} px-2 py-2 ${
        column ? "flex-row items-start" : "items-center"
      }`}
    >
      <button
        aria-label="Drag to reorder"
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
        className="mt-0.5 flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-faint hover:text-paper active:cursor-grabbing"
      >
        <svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden>
          {[1, 7, 13].map((y) => [1, 7].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
        </svg>
      </button>
      <div className={`flex min-w-0 flex-1 gap-3 ${column ? "flex-col" : "items-center"}`}>{children}</div>
    </Reorder.Item>
  );
}

function Thumb({ src }: { src?: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className="aspect-video w-14 shrink-0 rounded-[2px] object-cover" />
  ) : (
    <span className="aspect-video w-14 shrink-0 rounded-[2px] bg-ink-3" />
  );
}

function Field({ label, hint, bad, children }: { label: string; hint?: string | null; bad?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label text-faint">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className={`mt-1.5 block text-[12px] ${bad ? "text-red-300" : "text-faint"}`}>{hint}</span>}
    </label>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoFocus={autoFocus}
      className="h-10 w-full rounded-md border border-line bg-ink-2 px-3 text-[14px] outline-none transition-colors placeholder:text-faint focus:border-paper/30"
    />
  );
}

function Btn({
  children,
  onClick,
  primary,
  danger,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`h-9 shrink-0 rounded-md px-3.5 text-[13px] font-medium transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${
        primary
          ? "bg-paper text-ink hover:bg-white"
          : danger
            ? "text-red-300 hover:bg-red-400/10"
            : "border border-line text-paper hover:bg-ink-3"
      }`}
    >
      {children}
    </button>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-[13px] text-faint transition-colors hover:bg-ink-3 hover:text-paper disabled:opacity-25"
    >
      {children}
    </button>
  );
}

function SaveBar({ children, animated }: { children: React.ReactNode; animated?: boolean }) {
  return (
    <motion.div
      initial={animated ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.22, ease: EASE }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5">{children}</div>
    </motion.div>
  );
}
