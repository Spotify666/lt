"use client";

import { AnimatePresence, Reorder, motion, useDragControls } from "motion/react";
import { useRef, useState } from "react";
import { orderItems } from "@/lib/order";
import type { Item, SiteData } from "@/lib/types";

const EASE = [0.23, 1, 0.32, 1] as const;
const HL = "__highlights";

type Props = {
  data: SiteData;
  order: string[];
  setOrder: (v: string[]) => void;
  featured: string[];
  setFeatured: React.Dispatch<React.SetStateAction<string[]>>;
  itemOrder: Record<string, string[]>;
  setItemOrder: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  hiddenItems: string[];
  setHiddenItems: React.Dispatch<React.SetStateAction<string[]>>;
  hiddenGroups: string[];
  setHiddenGroups: React.Dispatch<React.SetStateAction<string[]>>;
  onReset: () => void;
  changed: boolean;
};

const shift = (ids: string[], id: string, to: number) => {
  const next = ids.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
};

/**
 * The view as a playlist: one row per section, works side by side in each row.
 * Rows move up and down and can be hidden. Tap a work to move it, highlight it or remove it;
 * on a computer, works and rows can also be dragged.
 */
export default function ViewArranger(p: Props) {
  const { data, order, featured, hiddenItems, hiddenGroups } = p;
  const [sel, setSel] = useState<{ row: string; id: string } | null>(null);
  const byGroup = new Map(data.groups.map((g) => [g.id, g]));
  const itemById = new Map(data.items.map((i) => [i.id, i]));
  const cellsOf = (gid: string) => orderItems(data.items.filter((i) => i.groupId === gid && !i.hidden), p.itemOrder[gid]);
  // A section whose works are all in Highlights shows nothing on the page, so it is not listed.
  const rows = order.filter((gid) => byGroup.has(gid) && cellsOf(gid).some((i) => !featured.includes(i.id)));
  const hl = featured.map((id) => itemById.get(id)).filter((i): i is Item => Boolean(i && !i.hidden));

  const toggle = (set: React.Dispatch<React.SetStateAction<string[]>>, id: string) =>
    set((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const moveRow = (gid: string, to: number) => p.setOrder(shift(order, gid, to));

  return (
    <div className="flex flex-col gap-3" onClick={(e) => e.target === e.currentTarget && setSel(null)}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-[13px] leading-relaxed text-mute">
          Each row is a section of the link, top to bottom. <span className="text-paper">Tap a work</span> to move it,
          put it in Highlights or remove it. Use the arrows on a row to move the whole section.
        </p>
        {p.changed && (
          <button onClick={p.onReset} className="label shrink-0 text-faint hover:text-paper">Reset</button>
        )}
      </div>

      {/* Highlights row: always first on the page */}
      <RowShell title="Highlights" note={hl.length ? "Top of the page. The first is the big banner." : null} accent>
        {hl.length === 0 ? (
          <p className="px-1 py-6 text-[13px] text-faint">Tap any work below and choose ★ Highlight to put it at the very top.</p>
        ) : (
          <Cells
            row={HL}
            ids={hl.map((i) => i.id)}
            items={hl}
            sel={sel}
            setSel={setSel}
            onReorder={(ids) => p.setFeatured(ids)}
            hiddenItems={[]}
            featured={[]}
            first
          />
        )}
        <Toolbar
          open={sel?.row === HL}
          index={sel ? featured.indexOf(sel.id) : -1}
          count={featured.length}
          onMove={(to) => sel && p.setFeatured((f) => shift(f, sel.id, to))}
          onDone={() => setSel(null)}
          actions={[{ label: "Remove from highlights", run: () => sel && (toggle(p.setFeatured, sel.id), setSel(null)) }]}
        />
      </RowShell>

      <Reorder.Group axis="y" values={rows} onReorder={(r) => p.setOrder([...r, ...order.filter((g) => !r.includes(g))])} className="flex flex-col gap-3">
        {rows.map((gid, idx) => {
          const cells = cellsOf(gid);
          const ids = cells.map((i) => i.id);
          const off = hiddenGroups.includes(gid);
          const out = cells.filter((i) => hiddenItems.includes(i.id)).length;
          const selected = sel?.row === gid ? sel.id : null;
          const isOut = selected ? hiddenItems.includes(selected) : false;
          const isHl = selected ? featured.includes(selected) : false;
          return (
            <SectionRow
              key={gid}
              gid={gid}
              title={byGroup.get(gid)!.title}
              off={off}
              note={off ? "Hidden from this link" : out ? `${out} removed` : null}
              isFirst={idx === 0}
              isLast={idx === rows.length - 1}
              onUp={() => moveRow(gid, idx - 1)}
              onDown={() => moveRow(gid, idx + 1)}
              onHide={() => {
                toggle(p.setHiddenGroups, gid);
                setSel(null);
              }}
            >
              {!off && (
                <>
                  <Cells
                    row={gid}
                    ids={ids}
                    items={cells}
                    sel={sel}
                    setSel={setSel}
                    onReorder={(next) => p.setItemOrder((o) => ({ ...o, [gid]: next }))}
                    hiddenItems={hiddenItems}
                    featured={featured}
                  />
                  <Toolbar
                    open={Boolean(selected)}
                    index={selected ? ids.indexOf(selected) : -1}
                    count={ids.length}
                    onMove={(to) => selected && p.setItemOrder((o) => ({ ...o, [gid]: shift(ids, selected, to) }))}
                    onDone={() => setSel(null)}
                    actions={
                      isOut
                        ? [{ label: "Put back", run: () => selected && toggle(p.setHiddenItems, selected) }]
                        : [
                            {
                              label: isHl ? "★ Unhighlight" : "★ Highlight",
                              run: () => selected && toggle(p.setFeatured, selected),
                            },
                            {
                              label: "Remove",
                              danger: true,
                              run: () => {
                                if (!selected) return;
                                toggle(p.setHiddenItems, selected);
                                p.setFeatured((f) => f.filter((x) => x !== selected));
                              },
                            },
                          ]
                    }
                  />
                </>
              )}
            </SectionRow>
          );
        })}
      </Reorder.Group>
    </div>
  );
}

function RowShell({ title, note, accent, children }: { title: string; note: string | null; accent?: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-lg border ${accent ? "border-glow/25" : "border-line"} bg-ink-2 px-3 pt-3 pb-3`}>
      <div className="flex items-baseline gap-2 px-1">
        <p className={`text-[14px] ${accent ? "text-glow" : ""}`}>{title}</p>
        {note && <p className="label truncate text-faint">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function SectionRow({
  gid,
  title,
  off,
  note,
  isFirst,
  isLast,
  onUp,
  onDown,
  onHide,
  children,
}: {
  gid: string;
  title: string;
  off: boolean;
  note: string | null;
  isFirst: boolean;
  isLast: boolean;
  onUp: () => void;
  onDown: () => void;
  onHide: () => void;
  children: React.ReactNode;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={gid}
      dragListener={false}
      dragControls={controls}
      transition={{ duration: 0.2, ease: EASE }}
      whileDrag={{ scale: 1.01, boxShadow: "0 16px 40px rgba(0,0,0,.55)", zIndex: 5 }}
      className={`relative rounded-lg border border-line bg-ink-2 px-3 pt-2.5 pb-3 ${off ? "pb-2.5" : ""}`}
    >
      <div className="flex items-center gap-1.5">
        <button
          aria-label="Drag section"
          onPointerDown={(e) => {
            e.preventDefault();
            controls.start(e);
          }}
          className="flex h-8 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-faint hover:text-paper active:cursor-grabbing"
        >
          <svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden>
            {[1, 7, 13].map((y) => [1, 7].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
          </svg>
        </button>
        <div className={`min-w-0 flex-1 ${off ? "opacity-40" : ""}`}>
          <p className={`truncate text-[14px] ${off ? "line-through" : ""}`}>{title}</p>
          {note && <p className="label truncate text-faint">{note}</p>}
        </div>
        <RoundBtn label="Move section up" onClick={onUp} disabled={isFirst || off}>↑</RoundBtn>
        <RoundBtn label="Move section down" onClick={onDown} disabled={isLast || off}>↓</RoundBtn>
        <button
          onClick={onHide}
          className={`label ml-1 h-8 shrink-0 rounded-full border px-3 transition-colors active:scale-[0.97] ${
            off ? "border-paper/40 text-paper" : "border-line text-mute hover:border-paper/30 hover:text-paper"
          }`}
        >
          {off ? "Show" : "Hide"}
        </button>
      </div>
      {children}
    </Reorder.Item>
  );
}

function RoundBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-[13px] text-mute transition-colors hover:border-paper/30 hover:text-paper active:scale-[0.95] disabled:opacity-25 disabled:active:scale-100"
    >
      {children}
    </button>
  );
}

function Cells({
  row,
  ids,
  items,
  sel,
  setSel,
  onReorder,
  hiddenItems,
  featured,
  first,
}: {
  row: string;
  ids: string[];
  items: Item[];
  sel: { row: string; id: string } | null;
  setSel: (v: { row: string; id: string } | null) => void;
  onReorder: (ids: string[]) => void;
  hiddenItems: string[];
  featured: string[];
  first?: boolean;
}) {
  const dragged = useRef(false);
  const fine = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  return (
    <div className="no-scrollbar -mx-3 mt-2.5 overflow-x-auto px-3">
      <Reorder.Group as="div" axis="x" values={ids} onReorder={onReorder} layoutScroll className="flex w-max gap-2">
        {items.map((it, k) => {
          const on = sel?.row === row && sel.id === it.id;
          const out = hiddenItems.includes(it.id);
          const star = featured.includes(it.id);
          return (
            <Reorder.Item
              as="div"
              key={it.id}
              value={it.id}
              dragListener={fine}
              onDragStart={() => (dragged.current = true)}
              onDragEnd={() => setTimeout(() => (dragged.current = false), 0)}
              transition={{ duration: 0.2, ease: EASE }}
              whileDrag={{ scale: 1.04, zIndex: 5 }}
              className="shrink-0"
            >
              <button
                onClick={() => !dragged.current && setSel(on ? null : { row, id: it.id })}
                aria-pressed={on}
                title={it.title}
                className={`block text-left ${first && k === 0 ? "w-[148px] sm:w-[176px]" : "w-[112px] sm:w-[132px]"}`}
              >
                <span
                  className={`relative block overflow-hidden rounded-[3px] ring-offset-2 ring-offset-ink-2 transition-[box-shadow,opacity,filter] duration-200 ${
                    on ? "ring-2 ring-paper" : ""
                  } ${out ? "opacity-60 grayscale" : ""}`}
                >
                  <Thumb item={it} />
                  {star && !out && <span className="absolute top-1 right-1 rounded-full bg-glow px-1.5 text-[10px] leading-4 text-ink">★</span>}
                  {out && <span className="label absolute inset-0 flex items-center justify-center bg-ink/55 text-paper">Removed</span>}
                </span>
                <span className={`mt-1.5 line-clamp-2 text-[11px] leading-tight ${on ? "text-paper" : out ? "text-faint line-through" : "text-mute"}`}>
                  {it.title}
                </span>
              </button>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
    </div>
  );
}

function Toolbar({
  open,
  index,
  count,
  onMove,
  onDone,
  actions,
}: {
  open: boolean;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onDone: () => void;
  actions: { label: string; run: () => void; danger?: boolean }[];
}) {
  return (
    <AnimatePresence initial={false}>
      {open && index >= 0 && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="overflow-hidden"
        >
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
            <RoundBtn label="Move to start" onClick={() => onMove(0)} disabled={index === 0}>⇤</RoundBtn>
            <RoundBtn label="Move left" onClick={() => onMove(index - 1)} disabled={index === 0}>←</RoundBtn>
            <RoundBtn label="Move right" onClick={() => onMove(index + 1)} disabled={index === count - 1}>→</RoundBtn>
            <span className="mx-1 h-5 w-px bg-line" />
            {actions.map((a) => (
              <button
                key={a.label}
                onClick={a.run}
                className={`label h-8 rounded-full border px-3 transition-colors active:scale-[0.97] ${
                  a.danger ? "border-red-400/30 text-red-300 hover:border-red-300/60" : "border-line text-mute hover:border-paper/30 hover:text-paper"
                }`}
              >
                {a.label}
              </button>
            ))}
            <button onClick={onDone} className="label ml-auto h-8 px-2 text-faint hover:text-paper">Done</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Thumb({ item }: { item: Item }) {
  return item.thumb ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.thumb} alt="" loading="lazy" decoding="async" draggable={false} className="block aspect-video w-full bg-ink-3 object-cover" />
  ) : (
    <span className="flex aspect-video w-full items-end bg-[radial-gradient(120%_90%_at_100%_0%,#2a2721_0%,#151514_60%)] p-1.5">
      <span className="line-clamp-2 font-serif text-[10px] leading-[1.05] text-paper/70 italic">{item.title}</span>
    </span>
  );
}
