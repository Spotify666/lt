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
} from "@/app/admin/actions";
import { PLATFORM_LABEL, platformOf, thumbFor } from "@/lib/media";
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
    <div className="min-h-dvh pb-32">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-5">
            <a href="/" target="_blank" className="label text-paper">
              {data.profile.name} <span className="text-faint">— Admin</span>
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
            <button onClick={() => logoutAction().then(() => location.reload())} className="label ml-3 text-faint hover:text-paper">
              Sign out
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
            Each view is the same portfolio with your chosen sections and pinned works first. Everything else follows in the
            default order. Share it as <span className="text-paper">{host || "your-site"}/keyword</span>.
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
                  {v.featured.length > 0 && <> · {v.featured.length} pinned</>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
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
  const [label, setLabel] = useState(view?.label ?? "");
  const [slug, setSlug] = useState(view?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(view));
  const [note, setNote] = useState(view?.note ?? "");
  const [groups, setGroups] = useState<string[]>(view?.groups ?? []);
  const [featured, setFeatured] = useState<string[]>(view?.featured ?? []);
  const [pending, start] = useTransition();

  const effSlug = slugTouched ? toSlug(slug) : toSlug(label);
  const err = effSlug ? slugError(effSlug) : null;
  const taken = data.views.some((v) => v.slug === effSlug && v.slug !== view?.slug);

  const save = () =>
    start(async () => {
      const r = await saveViewAction({ originalSlug: view?.slug, slug: effSlug, label, note, groups, featured });
      if (!r.ok) return notify(r.error, true);
      onSaved(r.data!, view?.slug);
    });

  return (
    <section>
      <button onClick={onCancel} className="label text-mute hover:text-paper">← All views</button>
      <h1 className="mt-4 font-serif text-4xl leading-none sm:text-5xl">{view ? "Edit view" : "New view"}</h1>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field label="Name" hint="Shown at the top of the page as “Selected for …”">
          <Input value={label} onChange={setLabel} placeholder="Real estate clients" autoFocus />
        </Field>
        <Field label="Keyword (link)" hint={err ?? (taken ? "Already used by another view" : `${host}/${effSlug || "keyword"}`)} bad={Boolean(err || taken)}>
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

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <PickList
          title="Sections first"
          help="These lead, in this order. All other sections follow in the default order."
          chosen={groups}
          setChosen={setGroups}
          options={data.groups.map((g) => ({
            id: g.id,
            title: g.title,
            meta: `${data.items.filter((i) => i.groupId === g.id && !i.hidden).length} works`,
          }))}
        />
        <PickList
          title="Pinned works"
          help="Shown first, as the large feature and the row below it."
          chosen={featured}
          setChosen={setFeatured}
          searchable
          options={data.items
            .filter((i) => !i.hidden)
            .map((i) => ({ id: i.id, title: i.title, meta: data.groups.find((g) => g.id === i.groupId)?.title ?? "", thumb: i.thumb }))}
        />
      </div>

      <SaveBar>
        <span className="label hidden text-faint sm:inline">{host}/{effSlug || "keyword"}</span>
        <div className="flex gap-2">
          <Btn onClick={onCancel}>Cancel</Btn>
          <Btn primary disabled={pending || !effSlug || Boolean(err) || taken} onClick={save}>
            {pending ? "Saving…" : "Save & copy link"}
          </Btn>
        </div>
      </SaveBar>
    </section>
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
          help="Pinned to the top of the main site. The first one is the large feature."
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
  const set = (k: keyof Profile) => (v: string) => setP((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(p) !== JSON.stringify(data.profile);

  return (
    <section className="max-w-2xl">
      <h1 className="font-serif text-4xl leading-none sm:text-5xl">Site details</h1>
      <p className="mt-3 text-[14px] text-mute">Shown in the header, title and footer of every page and view.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field label="Name"><Input value={p.name} onChange={set("name")} placeholder="Mouryaila" /></Field>
        <Field label="Role"><Input value={p.role} onChange={set("role")} placeholder="DOP" /></Field>
        <div className="sm:col-span-2">
          <Field label="Intro"><Input value={p.intro ?? ""} onChange={set("intro")} /></Field>
        </div>
        <Field label="Instagram URL"><Input value={p.instagram ?? ""} onChange={set("instagram")} placeholder="https://instagram.com/…" /></Field>
        <Field label="Linktree URL" hint="Used by “Sync from Linktree”"><Input value={p.linktree ?? ""} onChange={set("linktree")} /></Field>
      </div>
      <div className="mt-8 flex justify-end gap-2">
        <Btn disabled={!dirty} onClick={() => setP(data.profile)}>Discard</Btn>
        <Btn
          primary
          disabled={!dirty || pending}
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
    </section>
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
