"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headphones } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useStoryClock } from "@/components/story/use-story-clock";
import type { BodyBlock, Narration, PieceLang } from "@/lib/library/types";
import { BodyBlocks, type RenderSentence } from "./body-blocks";
import { NarrationBar } from "./narration-bar";
import { focusClasses, labelClasses, pieceLangProps } from "./styles";

/**
 * A reading page whose piece has narration: the same column, plus a Listen
 * control that starts the story clock. While listening, the current sentence
 * is a little brighter, the page follows it (until the reader scrolls by
 * hand), and tapping a sentence seeks there.
 */
export function NarratedPiece({
  blocks,
  narration,
  title,
  lang,
  cover
}: {
  blocks: BodyBlock[];
  narration: Narration;
  title: string;
  lang: PieceLang;
  /** The cover, rendered between the Listen control and the text */
  cover?: React.ReactNode;
}) {
  const t = useTranslations();
  const clock = useStoryClock({ timings: narration.timings, audioSrc: narration.audio });
  const { play, pause, seek, activeIndex } = clock;
  const reducedMotion = usePrefersReducedMotion();
  const [listening, setListening] = useState(false);
  const [following, setFollowing] = useState(true);
  const columnRef = useRef<HTMLDivElement>(null);
  const { dir } = pieceLangProps(lang);

  const start = () => {
    setListening(true);
    setFollowing(true);
    play();
  };
  const stop = () => {
    pause();
    setListening(false);
  };

  // Scrolling by hand (wheel, touch, keys) stops the page following along
  useEffect(() => {
    if (!listening) return;
    const unfollow = () => setFollowing(false);
    const onKey = (event: KeyboardEvent) => {
      if (["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End", " "].includes(event.key)) {
        const target = event.target as HTMLElement | null;
        if (target?.closest("[role='slider'], button, [role='button']")) return;
        unfollow();
      }
    };
    window.addEventListener("wheel", unfollow, { passive: true });
    window.addEventListener("touchmove", unfollow, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", unfollow);
      window.removeEventListener("touchmove", unfollow);
      window.removeEventListener("keydown", onKey);
    };
  }, [listening]);

  // Keep the current sentence in the upper third while following
  useEffect(() => {
    if (!listening || !following) return;
    const el = columnRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    if (!el) return;
    const top = el.getClientRects()[0]?.top ?? el.getBoundingClientRect().top;
    const target = window.scrollY + top - window.innerHeight * 0.32;
    if (Math.abs(target - window.scrollY) < 8) return;
    window.scrollTo({ top: target, behavior: reducedMotion ? "instant" : "smooth" });
  }, [listening, following, activeIndex, reducedMotion]);

  const seekTo = useCallback(
    (index: number) => {
      setFollowing(true);
      seek(narration.timings[index][0]);
    },
    [seek, narration.timings]
  );

  const renderSentence: RenderSentence = (sentence, index, content) => {
    // While listening, a sentence is a control that seeks to it
    const control = listening
      ? {
          role: "button",
          tabIndex: 0,
          "aria-current": index === activeIndex ? ("true" as const) : undefined,
          onClick: () => seekTo(index),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              seekTo(index);
            }
          }
        }
      : {};
    return (
      <span key={sentence.id} data-index={index} className='lib-sentence' {...control}>
        {content}
      </span>
    );
  };

  return (
    <>
      <div className='mb-10'>
        <button
          type='button'
          onClick={listening ? stop : start}
          aria-pressed={listening}
          className={cn(
            labelClasses,
            focusClasses,
            "inline-flex min-h-11 items-center gap-2.5 border-b border-[#D4AF37] pb-1 text-[#EDE6D8] transition-colors hover:text-[#D4AF37]"
          )}
        >
          <Headphones className='size-4 text-[#D4AF37]' strokeWidth={1.5} aria-hidden='true' />
          {t("library_listen")}
        </button>
      </div>

      {cover}

      <div ref={columnRef} {...pieceLangProps(lang)} className={cn("lib-prose", listening && "lib-listening")}>
        <BodyBlocks blocks={blocks} lang={lang} renderSentence={renderSentence} />
      </div>

      {listening && !following && (
        <button
          type='button'
          onClick={() => setFollowing(true)}
          className={cn(
            labelClasses,
            focusClasses,
            "fixed bottom-24 left-1/2 z-40 min-h-11 -translate-x-1/2 border-b border-[#D4AF37] bg-[#060506]/90 px-4 text-[#D4AF37] backdrop-blur-sm"
          )}
        >
          {t("library_player_follow")}
        </button>
      )}

      {listening && (
        <>
          {/* Room for the bar, so the last lines aren't hidden under it */}
          <div aria-hidden='true' className='h-20' />
          <NarrationBar clock={clock} title={title} lang={lang} dir={dir} onClose={stop} />
        </>
      )}
    </>
  );
}
