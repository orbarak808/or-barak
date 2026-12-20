"use client";

import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/stories/lookup";
import { PLAYBACK_RATES } from "./constants";
import type { StoryClock } from "./use-story-clock";

const SEEK_STEP = 5;

/** Clickable, draggable progress that fills from the inline start (right) */
function Progress({ clock }: { clock: StoryClock }) {
  const { subscribe, seek, duration, time } = clock;
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(
    () =>
      subscribe((t) => {
        const percent = `${Math.min(t / duration, 1) * 100}%`;
        if (fillRef.current) fillRef.current.style.width = percent;
        if (thumbRef.current) thumbRef.current.style.insetInlineStart = percent;
      }),
    [subscribe, duration]
  );

  const seekTo = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const rtl = getComputedStyle(track).direction === "rtl";
    const fraction = (rtl ? rect.right - clientX : clientX - rect.left) / rect.width;
    seek(Math.min(Math.max(fraction, 0), 1) * duration);
  };

  return (
    <div
      ref={trackRef}
      role='slider'
      tabIndex={0}
      aria-label='התקדמות בסיפור'
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${formatTime(time)} מתוך ${formatTime(duration)}`}
      className='group relative flex h-6 flex-1 cursor-pointer touch-none items-center outline-none'
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragging.current = true;
        seekTo(event.clientX);
      }}
      onPointerMove={(event) => dragging.current && seekTo(event.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={(event) => {
        // In RTL the story moves leftwards: ← forward, → back
        const step = { ArrowLeft: SEEK_STEP, ArrowRight: -SEEK_STEP, ArrowUp: SEEK_STEP, ArrowDown: -SEEK_STEP }[
          event.key
        ];
        if (step !== undefined) seek(time + step);
        else if (event.key === "Home") seek(0);
        else if (event.key === "End") seek(duration);
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <div className='relative h-[3px] w-full rounded-full bg-[#EDE3D2]/15 group-focus-visible:ring-1 group-focus-visible:ring-[#E2B86A]/70 group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-[#070504]'>
        <div ref={fillRef} className='absolute inset-y-0 start-0 rounded-full bg-[#E2B86A]' />
      </div>
      <div
        ref={thumbRef}
        className='absolute top-1/2 size-3 -translate-y-1/2 -ms-1.5 rounded-full bg-[#E2B86A] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'
      />
    </div>
  );
}

export function PlayerBar({
  clock,
  title,
  narrator,
  onReadOnly,
  hidden = false,
  className
}: {
  clock: StoryClock;
  title: string;
  narrator?: string;
  onReadOnly: () => void;
  hidden?: boolean;
  className?: string;
}) {
  const { playing, play, pause, rate, setRate, time, duration, simulated } = clock;
  const nextRate = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(rate as (typeof PLAYBACK_RATES)[number]) + 1) % PLAYBACK_RATES.length];

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 border-t border-[#E2B86A]/15 bg-[#070504]/90 backdrop-blur-md transition-[opacity,translate] duration-500",
        hidden && "pointer-events-none translate-y-full opacity-0",
        className
      )}
    >
      <div className='mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-nowrap sm:gap-x-5 sm:px-6'>
        <button
          type='button'
          onClick={playing ? pause : play}
          aria-label={playing ? "השהיה" : "נגינה"}
          className='flex size-11 shrink-0 items-center justify-center rounded-full border border-[#E2B86A] text-[#E2B86A] transition-colors hover:bg-[#E2B86A] hover:text-[#070504] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B86A]'
        >
          {playing ? (
            <Pause className='size-4 fill-current' strokeWidth={1.5} />
          ) : (
            <Play className='size-4 translate-x-px fill-current' strokeWidth={1.5} />
          )}
        </button>

        <div className='min-w-0 shrink-0 leading-tight'>
          <div className='story-serif text-[17px] text-[#FBF4E6]'>{title}</div>
          {narrator && <div className='text-xs text-[#B8AD9A]'>בקריינות {narrator}</div>}
        </div>

        <div className='order-last flex w-full items-center sm:order-none sm:w-auto sm:flex-1'>
          <Progress clock={clock} />
        </div>

        <div className='ms-auto flex shrink-0 items-center gap-3 sm:ms-0 sm:gap-4'>
          {simulated && (
            <span className='hidden rounded-full border border-[#C9A25A]/30 px-2 py-0.5 text-[11px] text-[#C9A25A] md:inline'>
              הדגמה · ללא קריינות
            </span>
          )}
          <bdi dir='ltr' className='text-[13px] tabular-nums text-[#B8AD9A]'>
            {formatTime(time)} / {formatTime(duration)}
          </bdi>
          <button
            type='button'
            onClick={() => setRate(nextRate)}
            aria-label={`מהירות הקראה ${rate}, מעבר ל־${nextRate}`}
            className='min-w-11 rounded-md px-1.5 py-1 text-[13px] font-medium tabular-nums text-[#EDE3D2] transition-colors hover:text-[#E2B86A] focus-visible:outline-2 focus-visible:outline-[#E2B86A]'
          >
            <bdi>{rate}×</bdi>
          </button>
          <button
            type='button'
            onClick={onReadOnly}
            className='text-[13px] text-[#B8AD9A] underline-offset-4 transition-colors hover:text-[#EDE3D2] hover:underline focus-visible:outline-2 focus-visible:outline-[#E2B86A]'
          >
            קריאה בלבד
          </button>
        </div>
      </div>
      {simulated && (
        <p className='pb-2 text-center text-[11px] text-[#C9A25A] md:hidden'>הדגמה · ללא קריינות</p>
      )}
    </div>
  );
}
