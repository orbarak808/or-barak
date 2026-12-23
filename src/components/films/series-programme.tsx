"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { LockedFilm } from "@/lib/content/videography";
import "./series-programme.css";

/** How long each film holds the screen before the next one comes up */
const ADVANCE_MS = 4500;
/** After a tap on a phone, the selection holds this long before moving on */
const TAP_HOLD_MS = 8000;

/**
 * A series as a screen and a programme: one large 16:9 frame showing the
 * selected film's poster, and the films as a numbered list beside it (below
 * it under 1024px). Hovering, focusing or tapping a row selects its film; with
 * no interaction the selection moves on by itself every 4.5s, shown by a thin
 * gold line filling under the selected row.
 *
 * Nothing here plays or links anywhere: the films are locked, and only their
 * titles and local posters are passed in.
 *
 * The auto-advance is driven by the progress line's own CSS animation (its
 * animationend moves the selection on), so pausing the animation pauses the
 * rhythm: while the pointer is over the block, a row has focus, a tap is
 * holding, the block is off screen or the tab is hidden.
 */
export function SeriesProgramme({
  films,
  label,
  comingSoonLabel
}: {
  films: LockedFilm[];
  /** The series' name, for the list's accessible label */
  label: string;
  comingSoonLabel: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [selected, setSelected] = useState(0);
  // What the screen reader hears: only selections the visitor made
  const [announced, setAnnounced] = useState("");

  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapHold, setTapHold] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const tapTimer = useRef<number | undefined>(undefined);
  const listId = useId();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(root);
    const onVisibility = () => setTabVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  const choose = useCallback(
    (index: number) => {
      setSelected(index);
      setAnnounced(films[index].title);
    },
    [films]
  );

  const advance = () => setSelected((index) => (index + 1) % films.length);

  const running =
    !reducedMotion && !hovering && !focused && !tapHold && onScreen && tabVisible;

  const onKeyDown = (event: React.KeyboardEvent) => {
    let next: number | undefined;
    if (event.key === "ArrowDown") next = Math.min(selected + 1, films.length - 1);
    else if (event.key === "ArrowUp") next = Math.max(selected - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = films.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    rowRefs.current[next]?.focus();
  };

  const onRowPointerDown = (index: number, event: React.PointerEvent) => {
    if (event.pointerType === "mouse") return;
    // A tap: select, and let the visitor look at it for a while
    choose(index);
    setTapHold(true);
    window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => setTapHold(false), TAP_HOLD_MS);
  };

  const fade = reducedMotion ? 0 : 600;
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <div
      ref={rootRef}
      className='grid gap-5 sm:gap-6 lg:grid-cols-12 lg:gap-x-12'
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovering(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setHovering(false)}
    >
      {/* The screen. In Hebrew too it stays on the left, the programme on the right */}
      <div className='lg:col-span-7 lg:rtl:order-last'>
        <div className='relative aspect-video overflow-hidden border border-[#EDE6D8]/15 bg-[#0d0b0c]'>
          {films.map((film, index) => {
            const active = index === selected;
            return (
              <Image
                key={film.poster}
                src={film.poster}
                alt=''
                width={1280}
                height={720}
                // Lazy, but they share one frame, so all six load together as
                // it nears the screen and a dissolve never meets an empty one
                loading='lazy'
                className='absolute inset-0 h-full w-full object-cover brightness-75 saturate-[.8]'
                style={{
                  opacity: active ? 1 : 0,
                  transform: active || reducedMotion ? "scale(1)" : "scale(1.03)",
                  zIndex: active ? 1 : 0,
                  // Incoming: fade and settle from 1.03. Outgoing: fade only,
                  // and reset its scale once it's gone.
                  transition: active
                    ? `opacity ${fade}ms ${ease}, transform ${fade}ms ${ease}`
                    : `opacity ${fade}ms ${ease}, transform 0ms linear ${fade}ms`
                }}
              />
            );
          })}
          <span className='absolute top-3 start-3 z-[2] rounded-sm bg-[rgba(6,5,6,0.55)] px-2 py-1 text-[11px] font-medium uppercase leading-none tracking-[0.2em] text-[#EDE6D8]/90 backdrop-blur-[2px]'>
            {comingSoonLabel}
          </span>
        </div>
      </div>

      {/* The programme */}
      <ul
        id={listId}
        role='listbox'
        aria-label={label}
        aria-orientation='vertical'
        onKeyDown={onKeyDown}
        // Keyboard focus pauses; the focus a tap or click leaves behind doesn't
        onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setFocused(false);
        }}
        className='grid grid-cols-2 gap-x-5 lg:col-span-5 lg:flex lg:flex-col lg:gap-0'
      >
        {films.map((film, index) => {
          const active = index === selected;
          return (
            <li
              key={film.poster}
              ref={(node) => {
                rowRefs.current[index] = node;
              }}
              role='option'
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onFocus={() => index !== selected && choose(index)}
              onPointerEnter={(event) =>
                event.pointerType === "mouse" && index !== selected && choose(index)
              }
              onPointerDown={(event) => onRowPointerDown(index, event)}
              className='group relative flex min-h-[48px] cursor-default select-none items-center gap-3 border-b border-[#EDE6D8]/10 outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060506] lg:flex-1 lg:gap-5 lg:first:border-t'
            >
              <span className='flex shrink-0 items-center gap-2 lg:gap-3'>
                {/* The short gold line beside the selected number */}
                <span
                  aria-hidden
                  className='hidden h-px bg-[#D4AF37] transition-[width] duration-500 lg:block'
                  style={{ width: active ? 20 : 0 }}
                />
                <span
                  className='text-[12px] font-semibold tabular-nums tracking-[0.14em] text-[#D4AF37] transition-opacity duration-500 lg:text-[13px]'
                  // Dimmed, still 4.5:1 against the background
                  style={{ opacity: active ? 1 : 0.66 }}
                >
                  {String(film.episode ?? index + 1).padStart(2, "0")}
                </span>
              </span>
              <span
                className='font-serif text-[17px] leading-tight text-[#EDE6D8] transition-opacity duration-500 sm:text-[20px] lg:text-[30px]'
                style={{ opacity: active ? 1 : 0.52 }}
              >
                {film.title}
              </span>

              {/* The rhythm: fills over 4.5s, then the next film comes up */}
              {active && !reducedMotion && (
                <span
                  aria-hidden
                  key={`progress-${selected}`}
                  className='series-progress absolute inset-x-0 -bottom-px h-px origin-left bg-[#D4AF37] rtl:origin-right'
                  style={{
                    animationDuration: `${ADVANCE_MS}ms`,
                    animationPlayState: running ? "running" : "paused"
                  }}
                  onAnimationEnd={advance}
                />
              )}
            </li>
          );
        })}
      </ul>

      <p className='sr-only' aria-live='polite' aria-atomic>
        {announced}
      </p>
    </div>
  );
}
