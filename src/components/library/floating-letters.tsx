"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import "./floating-letters.css";

const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת";

/** A small seeded random generator (mulberry32): the same layout on the server and in the browser */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Letter = {
  char: string;
  /** Horizontal position, % of the layer */
  x: number;
  /** Resting height when motion is reduced, % of the layer */
  y: number;
  size: number;
  gold: boolean;
  opacity: number;
  blur: number;
  /** One rise, bottom to top, in seconds */
  duration: number;
  /** Negative: starts part-way through its loop */
  delay: number;
  sway: number;
  swayDuration: number;
  rotate: number;
  /** How far it moves away from the pointer, 0..1 */
  depth: number;
  /** Shown on phones too (the rest are desktop only) */
  mobile: boolean;
};

function layout(count: number, mobileCount: number, goldShare: number, seed: number): Letter[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    // Size skews small: most letters are dust, a few are near and large
    const t = Math.pow(random(), 1.6);
    const size = Math.round(18 + t * 78);
    return {
      char: LETTERS[Math.floor(random() * LETTERS.length)],
      x: round(4 + random() * 92),
      y: round(6 + random() * 88),
      size,
      gold: random() < goldShare,
      // Larger letters are fainter, softer and a little faster: depth
      opacity: round(0.16 - t * 0.11 + (random() - 0.5) * 0.02),
      blur: round(t > 0.45 ? (t - 0.45) * 4 : 0),
      duration: round(90 - t * 40 - random() * 10),
      delay: round(-random() * 90),
      sway: Math.round(10 + random() * 26) * (random() < 0.5 ? -1 : 1),
      swayDuration: round(9 + random() * 10),
      rotate: round((random() * 2 - 1) * 8),
      depth: round(0.3 + t * 0.7),
      mobile: i < mobileCount
    };
  });
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

export type FloatingLettersProps = {
  /** false: render nothing (the switch while this is being tried out) */
  enabled?: boolean;
  /** Multiplies the letter count: 1 = about 36 on desktop, 16 on phones */
  density?: number;
  /** The main colour, and the accent a few letters take */
  color?: string;
  accent?: string;
  /** Share of letters in the accent colour, 0..1 */
  accentShare?: number;
  /** A CSS mask for the whole layer, e.g. to thin the letters behind text */
  mask?: string;
  /** Changes the layout */
  seed?: number;
  className?: string;
};

/**
 * The 22 Hebrew letters drifting slowly upward, like dust in a projector
 * beam. Purely decorative: aria-hidden, no pointer events, not selectable.
 *
 * Motion is CSS only (transform and opacity), so there is no work per frame.
 * It pauses while the layer is off screen or the tab is hidden; with reduced
 * motion the letters rest in place. On a fine pointer (a mouse), they lean a
 * few pixels away from it.
 */
export function FloatingLetters({
  enabled = true,
  density = 1,
  color = "#EDE6D8",
  accent = "#D4AF37",
  accentShare = 0.16,
  mask,
  seed = 7,
  className
}: FloatingLettersProps) {
  const ref = useRef<HTMLDivElement>(null);
  const letters = useMemo(
    () => layout(Math.round(36 * density), Math.round(16 * density), accentShare, seed),
    [density, accentShare, seed]
  );

  useEffect(() => {
    const layer = ref.current;
    if (!enabled || !layer) return;

    // Pause off screen and in a hidden tab
    let onScreen = false;
    const sync = () => layer.classList.toggle("fl-paused", !onScreen || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(layer);
    document.addEventListener("visibilitychange", sync);
    sync();

    // A mouse only: lean away from the pointer (a CSS variable, eased by a transition)
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const host = layer.parentElement;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (!fine.matches || reduced.matches || event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = layer.getBoundingClientRect();
        const dx = (event.clientX - box.left) / box.width - 0.5;
        const dy = (event.clientY - box.top) / box.height - 0.5;
        layer.style.setProperty("--fl-px", `${round(-dx * 14)}px`);
        layer.style.setProperty("--fl-py", `${round(-dy * 10)}px`);
      });
    };
    const onLeave = () => {
      layer.style.setProperty("--fl-px", "0px");
      layer.style.setProperty("--fl-py", "0px");
    };
    host?.addEventListener("pointermove", onMove);
    host?.addEventListener("pointerleave", onLeave);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ref}
      aria-hidden='true'
      className={cn("fl-layer", className)}
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
    >
      {letters.map((l, i) => (
        <span
          key={i}
          className={cn("fl-letter", !l.mobile && "fl-desktop")}
          style={
            {
              left: `${l.x}%`,
              "--fl-y": `${l.y}%`,
              "--fl-size": `${l.size}px`,
              "--fl-duration": `${l.duration}s`,
              "--fl-delay": `${l.delay}s`,
              "--fl-depth": l.depth
            } as React.CSSProperties
          }
        >
          <span className='fl-lean'>
            <span className='fl-rise'>
              {/* The letter is drawn by CSS from data-char: never part of the page's text */}
              <span
                className='fl-sway'
                data-char={l.char}
                style={
                  {
                    color: l.gold ? accent : color,
                    opacity: l.opacity,
                    filter: l.blur ? `blur(${l.blur}px)` : undefined,
                    "--fl-sway": `${l.sway}px`,
                    "--fl-rotate": `${l.rotate}deg`,
                    "--fl-sway-duration": `${l.swayDuration}s`,
                    "--fl-sway-delay": `${round(l.delay / 3)}s`
                  } as React.CSSProperties
                }
              />
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
