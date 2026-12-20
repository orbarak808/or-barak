"use client";

import { useEffect, useRef } from "react";
import { Pause, Play, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/stories/lookup";
import { PLAYBACK_RATES } from "@/components/story/constants";
import type { StoryClock } from "@/components/story/use-story-clock";
import { focusClasses, titleFontClass } from "./styles";
import type { PieceLang } from "@/lib/library/types";

const SEEK_STEP = 5;

/**
 * The gold progress line along the bar's top edge. Seekable by click, drag
 * and keyboard; it fills in the piece's reading direction.
 */
function ProgressLine({ clock, dir }: { clock: StoryClock; dir: "rtl" | "ltr" }) {
  const t = useTranslations();
  const { subscribe, seek, duration, time } = clock;
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(
    () =>
      subscribe((now) => {
        if (fillRef.current) fillRef.current.style.width = `${Math.min(now / duration, 1) * 100}%`;
      }),
    [subscribe, duration]
  );

  const seekTo = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const fraction = (dir === "rtl" ? rect.right - clientX : clientX - rect.left) / rect.width;
    seek(Math.min(Math.max(fraction, 0), 1) * duration);
  };

  // Forward is the reading direction: ← in Hebrew, → in English
  const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";

  return (
    <div
      ref={trackRef}
      dir={dir}
      role='slider'
      tabIndex={0}
      aria-label={t("library_player_progress")}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
      className='group absolute inset-x-0 -top-2 flex h-4 cursor-pointer touch-none items-center outline-none'
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragging.current = true;
        seekTo(event.clientX);
      }}
      onPointerMove={(event) => dragging.current && seekTo(event.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={(event) => {
        const step = { [forward]: SEEK_STEP, [back]: -SEEK_STEP, ArrowUp: SEEK_STEP, ArrowDown: -SEEK_STEP }[event.key];
        if (step !== undefined) seek(time + step);
        else if (event.key === "Home") seek(0);
        else if (event.key === "End") seek(duration);
        else return;
        event.preventDefault();
      }}
    >
      <div className='relative h-[2px] w-full bg-[#EDE6D8]/12 transition-[height] group-hover:h-[3px] group-focus-visible:h-[3px] group-focus-visible:bg-[#EDE6D8]/25'>
        <div ref={fillRef} className='absolute inset-y-0 start-0 bg-[#D4AF37]' />
      </div>
    </div>
  );
}

export function NarrationBar({
  clock,
  title,
  lang,
  dir,
  onClose
}: {
  clock: StoryClock;
  title: string;
  lang: PieceLang;
  dir: "rtl" | "ltr";
  onClose: () => void;
}) {
  const t = useTranslations();
  const { playing, play, pause, rate, setRate, time, duration, simulated } = clock;
  const nextRate =
    PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(rate as (typeof PLAYBACK_RATES)[number]) + 1) % PLAYBACK_RATES.length];
  const iconButton = cn(
    "flex size-11 shrink-0 items-center justify-center text-[#EDE6D8] transition-colors hover:text-[#D4AF37]",
    focusClasses
  );

  return (
    <div className='fixed inset-x-0 bottom-0 z-40 border-t border-[#EDE6D8]/8 bg-[#060506]/92 backdrop-blur-md'>
      <ProgressLine clock={clock} dir={dir} />
      <div className='mx-auto flex max-w-[708px] items-center gap-2 px-4 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-6'>
        <button
          type='button'
          onClick={playing ? pause : play}
          aria-label={playing ? t("library_player_pause") : t("library_player_play")}
          className={cn(iconButton, "-ms-2 text-[#D4AF37]")}
        >
          {playing ? (
            <Pause className='size-[18px] fill-current' strokeWidth={1.25} />
          ) : (
            <Play className='size-[18px] fill-current' strokeWidth={1.25} />
          )}
        </button>

        <div className='min-w-0 flex-1'>
          <p lang={lang} dir={dir} className={cn(titleFontClass(lang), "truncate text-[17px] leading-tight text-[#EDE6D8]")}>
            {title}
          </p>
          {simulated && <p className='truncate text-[11px] text-[#9C9588]'>{t("library_player_preview")}</p>}
        </div>

        <bdi dir='ltr' className='shrink-0 text-[13px] tabular-nums text-[#9C9588]'>
          {formatTime(time)} / {formatTime(duration)}
        </bdi>
        <button
          type='button'
          onClick={() => setRate(nextRate)}
          aria-label={t("library_player_speed", { rate, next: nextRate })}
          className={cn(iconButton, "w-12 text-[13px] font-medium tabular-nums")}
        >
          <bdi>{rate}×</bdi>
        </button>
        <button type='button' onClick={onClose} aria-label={t("library_player_close")} className={cn(iconButton, "-me-2")}>
          <X className='size-[18px]' strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
