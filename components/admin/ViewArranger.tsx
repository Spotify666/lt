"use client";

import { Reorder, useDragControls } from "motion/react";
import { orderItems } from "@/lib/order";
import type { Item, SiteData } from "@/lib/types";

const EASE = [0.23, 1, 0.32, 1] as const;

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
 * Rows move up and down and can be hidden. Every work has its own buttons to move it,
 * highlight it or remove it; on a computer, works and rows can also be dragged.
 */
export default function ViewArranger(p: Props) {
  const { data, order, featured, hiddenItems, hiddenGroups } = p;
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
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-mute">
          <p>Each row is one section of the link, top to bottom.</p>
          <p>
            <span className="text-paper">Row:</span> ↑ ↓ to move it, <span className="text-paper">Hide</span> to leave it out.
            <br />
            <span className="text-paper">Work:</span> ‹ › to move it in its row, ★ to put it at the top, ✕ to remove it.
          </p>
        </div>
        {p.changed && (
          <button onClick={p.onReset} className="label shrink-0 text-faint hover:text-paper">Reset</button>
        )}
      </div>

      {/* Highlights row: always first on the page */}
      <RowShell title="Highlights" note={hl.length ? "Top of the page. The first is the big banner." : null} accent>
        {hl.length === 0 ? (
          <p className="px-1 py-6 text-[13px] text-faint">Tap ★ on any work below to put it at the very top.</p>
        ) : (
          <Cells
            items={hl}
            onReorder={(ids) => p.setFeatured(ids)}
            onMove={(id, to) => p.setFeatured((f) => shift(f, id, to))}
            onRemove={(id) => toggle(p.setFeatured, id)}
            removeLabel="Remove from highlights"
            first
          />
        )}
      </RowShell>

      <Reorder.Group axis="y" values={rows} onReorder={(r) => p.setOrder([...r, ...order.filter((g) => !r.includes(g))])} className="flex flex-col gap-3">
        {rows.map((gid, idx) => {
          const cells = cellsOf(gid);
          const ids = cells.map((i) => i.id);
          const off = hiddenGroups.includes(gid);
          const out = cells.filter((i) => hiddenItems.includes(i.id)).length;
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
              onHide={() => toggle(p.setHiddenGroups, gid)}
            >
              {!off && (
                <Cells
                  items={cells}
                  onReorder={(next) => p.setItemOrder((o) => ({ ...o, [gid]: next }))}
                  onMove={(id, to) => p.setItemOrder((o) => ({ ...o, [gid]: shift(ids, id, to) }))}
                  isOut={(id) => hiddenItems.includes(id)}
                  isStar={(id) => featured.includes(id)}
                  onStar={(id) => toggle(p.setFeatured, id)}
                  onRemove={(id) => {
                    toggle(p.setHiddenItems, id);
                    p.setFeatured((f) => f.filter((x) => x !== id));
                  }}
                  onRestore={(id) => toggle(p.setHiddenItems, id)}
                  removeLabel="Remove from this link"
                />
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
  items,
  onReorder,
  onMove,
  isOut = () => false,
  isStar,
  onStar,
  onRemove,
  onRestore,
  removeLabel,
  first,
}: {
  items: Item[];
  onReorder: (ids: string[]) => void;
  onMove: (id: string, to: number) => void;
  isOut?: (id: string) => boolean;
  isStar?: (id: string) => boolean;
  onStar?: (id: string) => void;
  onRemove: (id: string) => void;
  onRestore?: (id: string) => void;
  removeLabel: string;
  first?: boolean;
}) {
  const ids = items.map((i) => i.id);
  const fine = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  return (
    <div className="no-scrollbar -mx-3 mt-2.5 overflow-x-auto px-3">
      <Reorder.Group as="div" axis="x" values={ids} onReorder={onReorder} layoutScroll className="flex w-max gap-2.5">
        {items.map((it, k) => {
          const out = isOut(it.id);
          const star = isStar?.(it.id) ?? false;
          return (
            <Reorder.Item
              as="div"
              key={it.id}
              value={it.id}
              dragListener={fine}
              transition={{ duration: 0.2, ease: EASE }}
              whileDrag={{ scale: 1.04, zIndex: 5 }}
              className={`shrink-0 ${first && k === 0 ? "w-[160px] sm:w-[176px]" : "w-[124px] sm:w-[136px]"}`}
              title={it.title}
            >
              <span className={`relative block overflow-hidden rounded-[3px] transition-[opacity,filter] duration-200 ${out ? "opacity-60 grayscale" : ""}`}>
                <Thumb item={it} />
                {star && !out && <span className="absolute top-1 left-1 rounded-full bg-glow px-1.5 text-[10px] leading-4 text-ink">★</span>}
                {out && <span className="label absolute inset-0 flex items-center justify-center bg-ink/55 text-paper">Removed</span>}
              </span>
              <span className={`mt-1.5 line-clamp-1 text-[11px] leading-tight ${out ? "text-faint line-through" : "text-mute"}`}>{it.title}</span>
              <span className="mt-1.5 flex items-center gap-1">
                {out ? (
                  <button
                    onClick={() => onRestore?.(it.id)}
                    onPointerDownCapture={(e) => e.stopPropagation()}
                    className="label h-7 flex-1 rounded-full border border-line text-mute transition-colors hover:border-paper/30 hover:text-paper active:scale-[0.97]"
                  >
                    Put back
                  </button>
                ) : (
                  <>
                    <CellBtn label="Move left" onClick={() => onMove(it.id, k - 1)} disabled={k === 0}>‹</CellBtn>
                    <CellBtn label="Move right" onClick={() => onMove(it.id, k + 1)} disabled={k === items.length - 1}>›</CellBtn>
                    {onStar && (
                      <CellBtn label={star ? "Remove from highlights" : "Highlight at the top"} onClick={() => onStar(it.id)} active={star}>
                        ★
                      </CellBtn>
                    )}
                    <CellBtn label={removeLabel} onClick={() => onRemove(it.id)} danger>✕</CellBtn>
                  </>
                )}
              </span>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
    </div>
  );
}

function CellBtn({
  label,
  onClick,
  disabled,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      onPointerDownCapture={(e) => e.stopPropagation()}
      className={`flex h-7 flex-1 items-center justify-center rounded-full border text-[13px] leading-none transition-colors active:scale-[0.94] disabled:opacity-20 disabled:active:scale-100 ${
        active
          ? "border-glow/60 bg-glow/15 text-glow"
          : danger
            ? "border-line text-faint hover:border-red-300/50 hover:text-red-300"
            : "border-line text-mute hover:border-paper/30 hover:text-paper"
      }`}
    >
      {children}
    </button>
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
