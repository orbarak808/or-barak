"use client";

/**
 * Development-only scene editor (?edit=1 under `next dev`). A tool, not part
 * of the design: mark where scenes start on the real text, set their
 * placeholder look, drag them around, preview in Watch, and save to
 * scenes.json through the dev-only API route. Never bundled in production.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { GripVertical, Play, Plus, Trash2, X } from "lucide-react";
import type { ResolvedScene, SceneLayout, SceneMotion, Sentence } from "@/lib/stories/types";
import { DEFAULT_DIM } from "../constants";

const TONES = [
  { name: "מנורה", value: "#D9963F" },
  { name: "שקיעה", value: "#C4693D" },
  { name: "לילה", value: "#3E5A8C" },
  { name: "חלון", value: "#8FA3B5" },
  { name: "נייר", value: "#D8C7A3" },
  { name: "ירוק", value: "#5E8060" },
  { name: "אדום", value: "#9E3B34" }
];
const LAYOUTS: SceneLayout[] = ["overlay", "split", "intertitle", "letter", "breath"];
const MOTIONS: SceneMotion[] = ["drift", "pushIn", "none"];

const field = "w-full rounded border border-white/15 bg-black/40 px-2 py-1 text-[13px] text-white outline-none focus:border-[#E2B86A]";
const smallButton =
  "inline-flex items-center gap-1 rounded border border-white/20 px-2 py-1 text-[12px] text-white hover:border-[#E2B86A] hover:text-[#E2B86A] disabled:opacity-40";

const byStart = (a: ResolvedScene, b: ResolvedScene) => a.start - b.start;

export default function SceneEditor({
  slug,
  sentences,
  scenes,
  savedScenes,
  onChange,
  onPreviewScene,
  onPlayFrom
}: {
  slug: string;
  sentences: Sentence[];
  scenes: ResolvedScene[];
  savedScenes: ResolvedScene[];
  onChange: (scenes: ResolvedScene[]) => void;
  onPreviewScene: (id: string | null) => void;
  onPlayFrom: (index: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<number[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; target: number } | null>(null);
  const [baseline, setBaseline] = useState(savedScenes);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; message?: string }>({
    kind: "idle"
  });
  const dirty = JSON.stringify(scenes) !== JSON.stringify(baseline);
  const selected = scenes.find((s) => s.id === selectedId) ?? null;
  const startAt = new Map(scenes.map((s) => [s.start, s]));

  // Where each sentence's first line sits within the text column
  useEffect(() => {
    const column = hostRef.current?.parentElement;
    if (!column) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const base = column.getBoundingClientRect().top;
        const next: number[] = [];
        column.querySelectorAll<HTMLElement>("[data-index]").forEach((el) => {
          next[Number(el.dataset.index)] = (el.getClientRects()[0]?.top ?? 0) - base;
        });
        setTops(next);
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(column);
    measure();
    document.fonts?.ready.then(measure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scenes]);

  // Hovering a sentence offers "scene starts here" in the margin
  useEffect(() => {
    const column = hostRef.current?.parentElement;
    if (!column) return;
    const onMove = (event: MouseEvent) => {
      const el = (event.target as Element).closest<HTMLElement>("[data-index]");
      if (el) setHover(Number(el.dataset.index));
    };
    column.addEventListener("mousemove", onMove);
    return () => column.removeEventListener("mousemove", onMove);
  }, []);

  // The stage previews the scene being edited
  useEffect(() => {
    onPreviewScene(selectedId);
  }, [selectedId, onPreviewScene]);
  useEffect(() => () => onPreviewScene(null), [onPreviewScene]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSelectedId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const update = (id: string, patch: Partial<ResolvedScene>) =>
    onChange(scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)).sort(byStart));

  const addScene = (start: number) => {
    const n = Math.max(0, ...scenes.map((s) => Number(s.id.match(/(\d+)$/)?.[1] ?? 0))) + 1;
    const scene: ResolvedScene = {
      id: `scene-${n}`,
      start,
      media: { type: "placeholder", tone: TONES[(n - 1) % TONES.length].value, label: `scene ${n}` },
      motion: "drift",
      layout: "overlay",
      dim: DEFAULT_DIM
    };
    onChange([...scenes, scene].sort(byStart));
    setSelectedId(scene.id);
  };

  const remove = (id: string) => {
    onChange(scenes.filter((s) => s.id !== id));
    setSelectedId(null);
  };

  // Dragging a scene start onto another sentence
  const startDrag = useCallback((event: React.PointerEvent, scene: ResolvedScene) => {
    event.preventDefault();
    setDrag({ id: scene.id, target: scene.start });
  }, []);
  useEffect(() => {
    if (!drag) return;
    const onMove = (event: PointerEvent) => {
      const el = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((node) => node instanceof HTMLElement && node.dataset.index) as HTMLElement | undefined;
      if (el) setDrag((d) => (d ? { ...d, target: Number(el.dataset.index) } : d));
    };
    const onUp = () => {
      const taken = scenes.some((s) => s.start === drag.target && s.id !== drag.id);
      if (!taken) update(drag.id, { start: drag.target });
      setDrag(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  });

  const save = async () => {
    setStatus({ kind: "saving" });
    try {
      const response = await fetch(`/api/stories/${slug}/scenes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenes })
      });
      const result = (await response.json()) as { scenes?: ResolvedScene[]; error?: string };
      if (!response.ok || !result.scenes) throw new Error(result.error ?? response.statusText);
      setBaseline(result.scenes);
      onChange(result.scenes);
      setStatus({ kind: "saved", message: `נשמר · ${result.scenes.length} סצנות` });
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : String(error) });
    }
  };

  const top = (index: number) => tops[index] ?? -9999;

  return (
    <div ref={hostRef} className='pointer-events-none absolute inset-0 z-20 font-sans' dir='rtl'>
      {/* Existing scene starts: a thin gold rule and the label in the margin */}
      {scenes.map((scene) => (
        <div key={scene.id} className='absolute inset-x-0' style={{ top: top(scene.start) - 5 }}>
          <div className='h-px bg-[#E2B86A]' style={{ opacity: drag?.id === scene.id ? 0.3 : 0.9 }} />
          <div className='pointer-events-auto absolute start-1 top-1 flex max-w-[5.5rem] items-center gap-0.5'>
            <span
              onPointerDown={(event) => startDrag(event, scene)}
              className='cursor-grab touch-none text-[#E2B86A]/70 active:cursor-grabbing'
              title='גרירה למשפט אחר'
            >
              <GripVertical className='size-3.5' />
            </span>
            <button
              type='button'
              onClick={() => setSelectedId(scene.id)}
              className='truncate rounded bg-[#E2B86A] px-1.5 py-0.5 text-[11px] font-semibold text-[#0C0907]'
              title={scene.id}
            >
              {scene.media.type === "placeholder" ? scene.media.label : scene.id}
            </button>
          </div>
        </div>
      ))}

      {drag && (
        <div
          className='absolute inset-x-0 border-t border-dashed border-[#E2B86A]'
          style={{ top: top(drag.target) - 5 }}
        />
      )}

      {/* Hover marker: "scene starts here" */}
      {hover !== null && !drag && !startAt.has(hover) && (
        <div className='pointer-events-auto absolute start-1 flex flex-col gap-1' style={{ top: top(hover) - 2 }}>
          <button
            type='button'
            onClick={() => addScene(hover)}
            className='inline-flex items-center gap-0.5 rounded border border-[#E2B86A]/60 bg-[#0C0907] px-1.5 py-0.5 text-[11px] text-[#E2B86A] hover:bg-[#E2B86A] hover:text-[#0C0907]'
            title='סצנה מתחילה כאן'
          >
            <Plus className='size-3' />
            סצנה
          </button>
          <button
            type='button'
            onClick={() => onPlayFrom(hover)}
            className='inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-[#EDE3D2]/70 hover:text-[#E2B86A]'
          >
            <Play className='size-3' />
            נגן מכאן
          </button>
        </div>
      )}

      {/* Edit panel */}
      {selected && (
        <div className='pointer-events-auto fixed bottom-16 end-4 z-50 w-72 space-y-3 rounded-lg border border-white/15 bg-[#16110D]/95 p-4 text-[13px] text-white shadow-2xl backdrop-blur'>
          <div className='flex items-center justify-between'>
            <span className='font-semibold'>
              {selected.id} · <bdi>{sentences[selected.start].id}</bdi>
            </span>
            <button type='button' onClick={() => setSelectedId(null)} aria-label='סגירה'>
              <X className='size-4' />
            </button>
          </div>
          <p className='line-clamp-2 text-[12px] text-white/50'>{sentences[selected.start].text}</p>

          {selected.media.type === "placeholder" ? (
            <>
              <label className='block space-y-1'>
                <span className='text-white/60'>תווית</span>
                <input
                  className={field}
                  value={selected.media.label}
                  onChange={(event) =>
                    selected.media.type === "placeholder" &&
                    update(selected.id, { media: { ...selected.media, label: event.target.value } })
                  }
                />
              </label>
              <div className='space-y-1'>
                <span className='text-white/60'>גוון</span>
                <div className='flex flex-wrap items-center gap-1.5'>
                  {TONES.map((tone) => (
                    <button
                      key={tone.value}
                      type='button'
                      title={tone.name}
                      aria-label={tone.name}
                      onClick={() =>
                        selected.media.type === "placeholder" &&
                        update(selected.id, { media: { ...selected.media, tone: tone.value } })
                      }
                      className='size-6 rounded-full border-2'
                      style={{
                        background: tone.value,
                        borderColor:
                          selected.media.type === "placeholder" && selected.media.tone === tone.value
                            ? "#fff"
                            : "transparent"
                      }}
                    />
                  ))}
                  <input
                    type='color'
                    aria-label='גוון חופשי'
                    value={selected.media.tone}
                    onChange={(event) =>
                      selected.media.type === "placeholder" &&
                      update(selected.id, { media: { ...selected.media, tone: event.target.value } })
                    }
                    className='h-6 w-8 cursor-pointer bg-transparent'
                  />
                </div>
              </div>
            </>
          ) : (
            <p className='text-white/60'>
              מדיה: <bdi>{selected.media.type}</bdi> (עריכה ב־scenes.json)
            </p>
          )}

          <div className='grid grid-cols-2 gap-2'>
            <label className='space-y-1'>
              <span className='text-white/60'>layout</span>
              <select
                className={field}
                value={selected.layout}
                onChange={(event) => update(selected.id, { layout: event.target.value as SceneLayout })}
              >
                {LAYOUTS.map((layout) => (
                  <option key={layout}>{layout}</option>
                ))}
              </select>
            </label>
            <label className='space-y-1'>
              <span className='text-white/60'>motion</span>
              <select
                className={field}
                value={selected.motion ?? "none"}
                onChange={(event) => update(selected.id, { motion: event.target.value as SceneMotion })}
              >
                {MOTIONS.map((motion) => (
                  <option key={motion}>{motion}</option>
                ))}
              </select>
            </label>
          </div>
          <label className='block space-y-1'>
            <span className='text-white/60'>
              dim <bdi>{(selected.dim ?? DEFAULT_DIM).toFixed(2)}</bdi>
            </span>
            <input
              type='range'
              min={0}
              max={1}
              step={0.05}
              value={selected.dim ?? DEFAULT_DIM}
              onChange={(event) => update(selected.id, { dim: Number(event.target.value) })}
              className='w-full accent-[#E2B86A]'
            />
          </label>

          <div className='flex items-center justify-between pt-1'>
            <button type='button' className={smallButton} onClick={() => onPlayFrom(selected.start)}>
              <Play className='size-3' /> נגן מכאן
            </button>
            <button type='button' className={smallButton} onClick={() => remove(selected.id)}>
              <Trash2 className='size-3' /> מחיקה
            </button>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className='pointer-events-auto fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center gap-3 border-t border-white/10 bg-[#16110D]/95 px-4 py-2 text-[13px] text-white backdrop-blur'>
        <span className='font-semibold text-[#E2B86A]'>עורך סצנות</span>
        <span className='text-white/60'>
          <bdi>{scenes.length}</bdi> סצנות{dirty && " · שינויים שלא נשמרו"}
        </span>
        <span className='hidden text-white/40 md:inline'>ריחוף מעל משפט מסמן תחילת סצנה · גרירת התווית מזיזה אותה</span>
        <span className='ms-auto' />
        {status.message && (
          <span className={status.kind === "error" ? "max-w-md truncate text-red-300" : "text-white/60"} title={status.message}>
            {status.message}
          </span>
        )}
        <button type='button' className={smallButton} disabled={!dirty} onClick={() => onChange(baseline)}>
          ביטול שינויים
        </button>
        <button
          type='button'
          className={`${smallButton} border-[#E2B86A] text-[#E2B86A]`}
          disabled={!dirty || status.kind === "saving"}
          onClick={save}
        >
          {status.kind === "saving" ? "שומר…" : "שמירה"}
        </button>
      </div>
    </div>
  );
}
