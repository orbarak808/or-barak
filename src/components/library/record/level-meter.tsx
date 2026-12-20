"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { readPeakDb } from "./microphone";

const FLOOR = -60;
const HOLD_MS = 1500;
const QUIET_WINDOW_MS = 4000;

const toPercent = (db: number) => Math.max(0, Math.min(100, ((Math.max(db, FLOOR) - FLOOR) / -FLOOR) * 100));

/**
 * A peak meter in dBFS with peak hold. The good zone (peaks between -12 and
 * -6 dB) is marked; clipping (0 dB) and a signal that stays under -30 dB get
 * a plain warning.
 */
export function LevelMeter({
  analyser,
  compact = false,
  warnQuiet = true
}: {
  analyser: AnalyserNode;
  compact?: boolean;
  /** Off while nobody is meant to be speaking */
  warnQuiet?: boolean;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(FLOOR);
  const [clipped, setClipped] = useState(false);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    const buffer = new Float32Array(analyser.fftSize);
    let hold = { db: -Infinity, at: 0 };
    let loudest = { db: -Infinity, since: performance.now() };
    let clipAt = 0;
    let shown = FLOOR;
    let frame = 0;
    const tick = (now: number) => {
      const db = readPeakDb(analyser, buffer);
      if (db >= hold.db || now - hold.at > HOLD_MS) hold = { db, at: now };
      if (db >= -0.1) clipAt = now;
      loudest.db = Math.max(loudest.db, db);
      if (now - loudest.since > QUIET_WINDOW_MS) {
        setQuiet(loudest.db < -30);
        loudest = { db: -Infinity, since: now };
      }
      setClipped(now - clipAt < 2500 && clipAt > 0);
      if (barRef.current) barRef.current.style.transform = `scaleX(${toPercent(db) / 100})`;
      if (holdRef.current) holdRef.current.style.left = `${toPercent(hold.db)}%`;
      // The number updates a few times a second, the bar every frame
      if (Math.abs(hold.db - shown) > 0.5 || (hold.db === -Infinity) !== (shown === FLOOR)) {
        shown = Number.isFinite(hold.db) ? hold.db : FLOOR;
        setHeld(shown);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [analyser]);

  const warning = clipped ? "Clipping: turn the gain down" : warnQuiet && quiet ? "Too quiet: peaks under −30 dB" : null;
  const inZone = held >= -12 && held <= -6;

  return (
    <div className={cn(compact ? "w-64" : "w-full")} dir="ltr">
      <div className={cn("relative overflow-hidden bg-white/[0.06]", compact ? "h-1.5" : "h-3")}>
        {/* The good zone: -12 to -6 dBFS */}
        <div
          className="absolute inset-y-0 bg-[#D4AF37]/20"
          style={{ left: `${toPercent(-12)}%`, width: `${toPercent(-6) - toPercent(-12)}%` }}
        />
        <div
          ref={barRef}
          className={cn("absolute inset-0 origin-left", clipped ? "bg-[#d0473f]" : "bg-[#EDE6D8]/70")}
          style={{ transform: "scaleX(0)" }}
        />
        <div ref={holdRef} className="absolute inset-y-0 w-[2px] bg-[#D4AF37]" style={{ left: "0%" }} />
      </div>
      {!compact && (
        <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-[#9C9588]">
          {[-60, -48, -36, -24, -12, -6, 0].map((db) => (
            <span key={db}>{db}</span>
          ))}
        </div>
      )}
      <div className={cn("flex items-center gap-3 tabular-nums", compact ? "mt-1 justify-end whitespace-nowrap text-[11px]" : "mt-3 text-[13px]")}>
        <span className={cn(inZone ? "text-[#D4AF37]" : "text-[#EDE6D8]/80")}>
          peak {held <= FLOOR ? "−∞" : held.toFixed(1)} dBFS
        </span>
        {warning ? (
          <span className={clipped ? "text-[#ff6b5f]" : "text-[#e3a35a]"}>{warning}</span>
        ) : (
          !compact && <span className="text-[#9C9588]">aim for peaks in the gold zone (−12 to −6)</span>
        )}
      </div>
    </div>
  );
}
