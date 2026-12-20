"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResolvedScene, Sentence } from "@/lib/stories/types";
import { EndCard } from "./end-card";
import { MediaStage } from "./media-stage";
import { PlayerBar } from "./player-bar";
import { SentenceText } from "./sentence-text";
import type { StoryClock } from "./use-story-clock";

const CHROME_IDLE_MS = 2500;
const LINE_FADE = 0.4;

/** The letter line on paper, written right to left over its duration */
function LetterLine({
  sentence,
  window: [start, end],
  clock,
  reducedMotion
}: {
  sentence: Sentence;
  window: [number, number];
  clock: StoryClock;
  reducedMotion: boolean;
}) {
  const { subscribe } = clock;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reducedMotion) return;
    return subscribe((t) => {
      const progress = Math.min(Math.max((t - start) / Math.max(end - start, 0.1), 0), 1);
      ref.current?.style.setProperty("--reveal", progress.toFixed(4));
    });
  }, [subscribe, start, end, reducedMotion]);
  return (
    <div className='story-paper story-letter-font story-prose w-full max-w-[36rem] px-8 text-[20px] sm:px-10 lg:text-[23px]'>
      <p>
        <span ref={ref} className={reducedMotion ? undefined : "story-reveal"}>
          <SentenceText sentence={sentence} />
        </span>
      </p>
    </div>
  );
}

/**
 * Watch: media fills the screen, only the current sentence shows, set like a
 * line in a book. Keys: Space play/pause, ← next sentence, → previous (RTL),
 * Esc exits.
 */
export function WatchOverlay({
  title,
  author,
  narrator,
  sentences,
  timings,
  scene,
  nextScene,
  sceneWindow,
  activeIndex,
  clock,
  reducedMotion,
  onExit,
  onReadOnly,
  onReplay
}: {
  title: string;
  author: string;
  narrator?: string;
  sentences: Sentence[];
  timings: [number, number][];
  scene: ResolvedScene;
  nextScene?: ResolvedScene;
  sceneWindow: [number, number];
  activeIndex: number;
  clock: StoryClock;
  reducedMotion: boolean;
  onExit: () => void;
  onReadOnly: () => void;
  onReplay: () => void;
}) {
  const { playing, play, pause, seek, time, ended } = clock;
  const sentence = sentences[activeIndex];
  const next = sentences[activeIndex + 1];
  // Between sections: about 1.5s of near-black, no line
  const inBreak = Boolean(next && next.section !== sentence.section && time > timings[activeIndex][1]);

  const [chromeVisible, setChromeVisible] = useState(true);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    setChromeVisible(true);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setChromeVisible(false), CHROME_IDLE_MS);
  }, []);
  useEffect(() => {
    idleTimer.current = setTimeout(() => setChromeVisible(false), CHROME_IDLE_MS);
    return () => clearTimeout(idleTimer.current);
  }, []);
  const showChrome = chromeVisible || !playing || ended;

  // Keyboard, and no page scroll behind the overlay
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === " " && !target.closest("button, [role=slider]")) {
        event.preventDefault();
        if (playing) pause();
        else play();
      } else if (event.key === "ArrowLeft" && activeIndex < sentences.length - 1) {
        seek(timings[activeIndex + 1][0]);
      } else if (event.key === "ArrowRight") {
        seek(timings[Math.max(activeIndex - 1, 0)][0]);
      } else if (event.key === "Escape") {
        onExit();
      } else return;
      wake();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, play, pause, seek, activeIndex, sentences.length, timings, onExit, wake]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  const layout = scene.layout;
  const kind =
    layout === "intertitle"
      ? "intertitle"
      : layout === "letter" || sentence.style === "letter"
        ? "letter"
        : layout === "breath"
          ? "breath"
          : "line";
  const [start, end] = timings[activeIndex];
  // breath: the line shows briefly, then the image holds
  const breathHold = Math.min(Math.max((end - start) * 0.5, 2), 4) / clock.rate;

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label={`${title}, צפייה`}
      onPointerMove={wake}
      onPointerDown={wake}
      className={cn("fixed inset-0 z-[80] bg-[#070504]", !showChrome && "cursor-none")}
    >
      <MediaStage
        className='absolute inset-0'
        scene={scene}
        nextScene={nextScene}
        sceneWindow={sceneWindow}
        clock={clock}
        clocked
        reducedMotion={reducedMotion}
      />
      {kind !== "intertitle" && (
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#070504]/92 via-[#070504]/55 to-transparent'
        />
      )}

      <div aria-live='off' className='absolute inset-0'>
        <AnimatePresence initial={false}>
          {!inBreak && !ended && (
            <motion.div
              key={sentence.id}
              className={cn(
                "absolute inset-0 flex justify-center px-6 sm:px-10",
                kind === "intertitle" ? "items-center" : "items-end pb-[clamp(7rem,19vh,12rem)]"
              )}
              initial={{ opacity: 0 }}
              animate={
                kind === "breath" && !reducedMotion
                  ? { opacity: [0, 1, 1, 0], transition: { duration: breathHold, times: [0, 0.12, 0.7, 1] } }
                  : { opacity: 1 }
              }
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : LINE_FADE }}
            >
              {kind === "letter" ? (
                <LetterLine
                  sentence={sentence}
                  window={timings[activeIndex]}
                  clock={clock}
                  reducedMotion={reducedMotion}
                />
              ) : kind === "intertitle" ? (
                <p className='story-serif max-w-[18ch] text-center text-[34px] leading-[1.35] font-light text-[#FBF4E6] lg:text-[60px]'>
                  <SentenceText sentence={sentence} />
                </p>
              ) : (
                <p className='story-serif story-prose max-w-[30em] text-center text-[23px] leading-[1.6] font-light text-pretty text-[#FBF4E6] [text-shadow:0_1px_18px_rgba(7,5,4,0.8)] sm:text-[28px] lg:text-[34px]'>
                  <SentenceText sentence={sentence} />
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div
        aria-hidden='true'
        className={cn(
          "pointer-events-none absolute inset-0 bg-[#070504] transition-opacity duration-700",
          inBreak || ended ? "opacity-95" : "opacity-0"
        )}
      />

      {ended && (
        <EndCard title={title} author={author} onReplay={onReplay} className='absolute inset-0 z-10 px-6' />
      )}

      <button
        type='button'
        onClick={onExit}
        aria-label='יציאה מצפייה'
        className={cn(
          "absolute top-4 end-4 z-20 flex size-10 items-center justify-center rounded-full bg-[#070504]/60 text-[#EDE3D2] backdrop-blur-sm transition-opacity duration-500 hover:text-[#E2B86A] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#E2B86A]",
          showChrome ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <X className='size-5' strokeWidth={1.5} />
      </button>

      <PlayerBar
        clock={clock}
        title={title}
        narrator={narrator}
        onReadOnly={onReadOnly}
        hidden={!showChrome}
        className='absolute'
      />
    </div>
  );
}
