"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ResolvedScene, Sentence } from "@/lib/stories/types";
import { SentenceText } from "./sentence-text";
import type { StoryClock } from "./use-story-clock";

type Kind = "prose" | "letter" | "intertitle";
type Chunk = { key: string; indexes: number[] };
type Item =
  | { type: "break"; key: string }
  | { type: "group"; kind: Kind; key: string; chunks: Chunk[] };

// Characters per paper sheet before the letter continues on a new one
const SHEET_CHARS = 950;

/**
 * Paragraph chunks grouped by how they're set: prose, the letter (paper),
 * or intertitles. A paragraph only splits where its sentences change kind.
 */
function buildItems(sentences: Sentence[], scenes: ResolvedScene[]): Item[] {
  const sceneOf: ResolvedScene[] = [];
  let sceneIndex = 0;
  sentences.forEach((_, i) => {
    while (sceneIndex + 1 < scenes.length && scenes[sceneIndex + 1].start <= i) sceneIndex++;
    sceneOf[i] = scenes[sceneIndex];
  });
  const kindOf = (i: number): Kind =>
    sceneOf[i].layout === "intertitle"
      ? "intertitle"
      : sceneOf[i].layout === "letter" || sentences[i].style === "letter"
        ? "letter"
        : "prose";

  const items: Item[] = [];
  sentences.forEach((s, i) => {
    const prev = sentences[i - 1];
    const kind = kindOf(i);
    if (prev && prev.section !== s.section) items.push({ type: "break", key: `break-${s.id}` });
    const last = items[items.length - 1];
    let group = last?.type === "group" && last.kind === kind ? last : null;
    if (!group) {
      group = { type: "group", kind, key: `group-${s.id}`, chunks: [] };
      items.push(group);
    }
    const chunk = group.chunks[group.chunks.length - 1];
    if (chunk && prev?.paragraph === s.paragraph) chunk.indexes.push(i);
    else group.chunks.push({ key: `p-${s.id}`, indexes: [i] });
  });
  return items;
}

/** Splits a letter's paragraphs into paper sheets of roughly SHEET_CHARS */
function toSheets(chunks: Chunk[], sentences: Sentence[]) {
  const sheets: Chunk[][] = [[]];
  let chars = 0;
  for (const chunk of chunks) {
    const length = chunk.indexes.reduce((n, i) => n + sentences[i].text.length, 0);
    if (chars > 0 && chars + length > SHEET_CHARS) {
      sheets.push([]);
      chars = 0;
    }
    sheets[sheets.length - 1].push(chunk);
    chars += length;
  }
  return sheets;
}

/** The active letter line, written right to left over its duration */
function Reveal({
  clock,
  window: [start, end],
  children
}: {
  clock: StoryClock;
  window: [number, number];
  children: React.ReactNode;
}) {
  const { subscribe } = clock;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(
    () =>
      subscribe((t) => {
        const progress = Math.min(Math.max((t - start) / Math.max(end - start, 0.1), 0), 1);
        ref.current?.style.setProperty("--reveal", progress.toFixed(4));
      }),
    [subscribe, start, end]
  );
  return (
    <span ref={ref} className='story-reveal'>
      {children}
    </span>
  );
}

type SentenceProps = {
  sentence: Sentence;
  index: number;
  listen: boolean;
  active: boolean;
  onPaper: boolean;
  reveal: React.ReactNode | null;
  reducedMotion: boolean;
  onSeek: (index: number) => void;
};

const SentenceSpan = memo(function SentenceSpan({
  sentence,
  index,
  listen,
  active,
  onPaper,
  reveal,
  reducedMotion,
  onSeek
}: SentenceProps) {
  return (
    <span
      data-index={index}
      data-sid={sentence.id}
      {...(listen && {
        role: "button",
        tabIndex: 0,
        "aria-current": active ? ("true" as const) : undefined,
        onClick: () => onSeek(index),
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSeek(index);
          }
        }
      })}
      className={cn(
        !reducedMotion && "transition-[opacity,color,background-color] duration-500",
        listen &&
          "cursor-pointer rounded-[3px] outline-none focus-visible:ring-1 focus-visible:ring-[#E2B86A]/70",
        listen && !active && "opacity-[0.34] hover:opacity-60",
        listen && active && "story-wash",
        listen && active && !onPaper && "text-[#FBF4E6]"
      )}
    >
      {reveal ?? <SentenceText sentence={sentence} />}
    </span>
  );
});

export function TextColumn({
  sentences,
  timings,
  scenes,
  mode,
  activeIndex,
  clock,
  reducedMotion,
  editing,
  onReadIndex,
  onSeekSentence,
  overlay,
  end
}: {
  sentences: Sentence[];
  timings: [number, number][];
  /** Scenes including the ambient default at the start */
  scenes: ResolvedScene[];
  mode: "read" | "listen";
  activeIndex: number;
  clock: StoryClock;
  reducedMotion: boolean;
  editing: boolean;
  onReadIndex: (index: number) => void;
  onSeekSentence: (index: number) => void;
  overlay?: React.ReactNode;
  end: React.ReactNode;
}) {
  const columnRef = useRef<HTMLDivElement>(null);
  const items = useMemo(() => buildItems(sentences, scenes), [sentences, scenes]);
  const listen = mode === "listen";

  // Read mode: the sentence nearest the upper third of the viewport is the
  // active one. The observer watches a band around that line.
  useEffect(() => {
    if (mode !== "read" || !columnRef.current) return;
    const visible = new Set<Element>();
    const pick = () => {
      const line = window.innerHeight / 3;
      let best: Element | null = null;
      let bestDistance = Infinity;
      visible.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const distance = line < rect.top ? rect.top - line : line > rect.bottom ? line - rect.bottom : 0;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = el;
        }
      });
      if (best) onReadIndex(Number((best as HTMLElement).dataset.index));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        pick();
      },
      { rootMargin: "-25% 0px -55% 0px" }
    );
    columnRef.current.querySelectorAll("[data-index]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [mode, items, onReadIndex]);

  // Listen mode: keep the active sentence in the upper third, until the
  // reader scrolls by hand. Then a pill offers the way back.
  const [following, setFollowing] = useState(true);
  useEffect(() => {
    if (!listen) return;
    const stop = () => setFollowing(false);
    const onKey = (event: KeyboardEvent) => {
      if (["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", onKey);
    };
  }, [listen]);

  useEffect(() => {
    if (!listen || !following) return;
    const el = columnRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    if (!el) return;
    const top = el.getClientRects()[0]?.top ?? el.getBoundingClientRect().top;
    const target = window.scrollY + top - window.innerHeight * 0.3;
    if (Math.abs(target - window.scrollY) < 8) return;
    window.scrollTo({ top: target, behavior: reducedMotion ? "instant" : "smooth" });
  }, [listen, following, activeIndex, reducedMotion]);

  // Tapping a sentence seeks there and picks up following again
  const seekSentence = useCallback(
    (index: number) => {
      setFollowing(true);
      onSeekSentence(index);
    },
    [onSeekSentence]
  );

  const renderSentences = (chunk: Chunk, onPaper: boolean) =>
    chunk.indexes.map((i, n) => {
      const s = sentences[i];
      const active = i === activeIndex;
      const reveal =
        listen && active && onPaper && !reducedMotion ? (
          <Reveal clock={clock} window={timings[i]}>
            <SentenceText sentence={s} />
          </Reveal>
        ) : null;
      return (
        <span key={s.id}>
          <SentenceSpan
            sentence={s}
            index={i}
            listen={listen}
            active={active}
            onPaper={onPaper}
            reveal={reveal}
            reducedMotion={reducedMotion}
            onSeek={seekSentence}
          />
          {s.lineBreakAfter ? <br /> : n < chunk.indexes.length - 1 ? " " : null}
        </span>
      );
    });

  return (
    <div
      ref={columnRef}
      className={cn(
        "relative px-6 pt-[42svh] pb-40 sm:px-10 lg:px-14 lg:pt-32",
        editing && "ps-24 sm:ps-28 lg:ps-32"
      )}
    >
      {items.map((item) =>
        item.type === "break" ? (
          <div
            key={item.key}
            aria-hidden='true'
            className='flex items-center justify-center gap-3 py-16 lg:py-20 text-[#C9A25A]/70'
          >
            <span className='size-1 rounded-full bg-current' />
            <span className='size-1 rounded-full bg-current' />
            <span className='size-1 rounded-full bg-current' />
          </div>
        ) : item.kind === "letter" ? (
          <div key={item.key} className='my-10 space-y-12 lg:my-14 lg:space-y-16'>
            {toSheets(item.chunks, sentences).map((sheet) => (
              <div
                key={sheet[0].key}
                className='story-paper story-letter-font story-prose -mx-1 px-6 text-[18px] sm:px-9 lg:text-[20px]'
              >
                {sheet.map((chunk) => (
                  <p key={chunk.key}>{renderSentences(chunk, true)}</p>
                ))}
              </div>
            ))}
          </div>
        ) : item.kind === "intertitle" ? (
          <div
            key={item.key}
            className='-mx-6 flex min-h-svh flex-col items-center justify-center gap-8 bg-[#070504] px-6 text-center sm:-mx-10 lg:-mx-14'
          >
            {item.chunks.map((chunk) => (
              <p
                key={chunk.key}
                className='story-serif max-w-[16ch] text-[34px] leading-[1.35] font-light text-[#FBF4E6] lg:text-[60px]'
              >
                {renderSentences(chunk, false)}
              </p>
            ))}
          </div>
        ) : (
          <div
            key={item.key}
            className='story-serif story-prose space-y-[1.15em] text-[19px] font-light text-[#EDE3D2] lg:text-[21px]'
          >
            {item.chunks.map((chunk) => (
              <p key={chunk.key}>{renderSentences(chunk, false)}</p>
            ))}
          </div>
        )
      )}
      {end}
      {overlay}
      {listen && !following && (
        <button
          type='button'
          onClick={() => setFollowing(true)}
          className='fixed bottom-28 start-1/2 z-40 -translate-x-1/2 rtl:translate-x-1/2 rounded-full border border-[#E2B86A]/50 bg-[#0C0907]/90 px-4 py-2 text-sm font-medium text-[#E2B86A] shadow-lg backdrop-blur-md transition-colors hover:bg-[#E2B86A] hover:text-[#0C0907] focus-visible:outline-2 focus-visible:outline-[#E2B86A] lg:start-[23%]'
        >
          חזרה לקריינות
        </button>
      )}
    </div>
  );
}
