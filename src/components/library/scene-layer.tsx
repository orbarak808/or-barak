"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { TONES, isTone, type ToneName } from "@/lib/library/tones";
import type { PieceLang, SceneHeading } from "@/lib/library/types";
import { focusClasses, padNumber, pieceLangProps } from "./styles";

/** Where a scene counts as "on screen": its heading has passed this line */
const READING_LINE = 0.45;

type Position = {
  /** Index of the current scene (the first one before any has been reached) */
  current: number;
  /** The reader is inside the body: the rail and the phone line show */
  inBody: boolean;
};

function readPosition(scenes: SceneHeading[], bodyId: string): Position {
  const line = window.innerHeight * READING_LINE;
  let current = 0;
  scenes.forEach((scene, i) => {
    const el = document.getElementById(scene.id);
    if (el && el.getBoundingClientRect().top <= line) current = i;
  });
  const first = document.getElementById(scenes[0]?.id ?? "");
  const body = document.getElementById(bodyId);
  const inBody = Boolean(
    first &&
    body &&
    first.getBoundingClientRect().top < window.innerHeight * 0.8 &&
    body.getBoundingClientRect().bottom > window.innerHeight * 0.4
  );
  return { current, inBody };
}

/**
 * What a piece with scene headings adds around its column:
 * - a soft glow behind the page in the current scene's tone, cross-fading
 *   when a new scene reaches the reading line;
 * - on wide screens, a quiet rail of the scenes beside the column (click to
 *   jump); on smaller screens, the current scene's name in a slim line under
 *   the navbar.
 */
export function SceneLayer({ scenes, lang, bodyId }: { scenes: SceneHeading[]; lang: PieceLang; bodyId: string }) {
  const t = useTranslations();
  const reducedMotion = usePrefersReducedMotion();
  const [{ current, inBody }, setPosition] = useState<Position>({
    current: 0,
    inBody: false
  });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = readPosition(scenes, bodyId);
        setPosition((prev) => (prev.current === next.current && prev.inBody === next.inBody ? prev : next));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scenes, bodyId]);

  const jump = (event: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    event.preventDefault();
    el.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
  };

  // One glow layer per tone the piece uses; only the current one is lit
  const tones = [...new Set(scenes.map((s) => s.tone).filter(isTone))] as ToneName[];
  const activeTone = scenes[current]?.tone;
  const scene = scenes[current];
  const langProps = pieceLangProps(lang);

  return (
    <>
      {tones.length > 0 && (
        <div aria-hidden='true' className='pointer-events-none fixed inset-0 -z-10'>
          {tones.map((name) => (
            <div
              key={name}
              className={cn(
                "absolute inset-0 transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none",
                name === activeTone ? "opacity-100" : "opacity-0"
              )}
              style={{
                background: [
                  `radial-gradient(60% 45% at 50% 22%, ${TONES[name].primary}, transparent 72%)`,
                  `radial-gradient(45% 40% at 18% 88%, ${TONES[name].secondary}, transparent 70%)`
                ].join(", ")
              }}
            />
          ))}
        </div>
      )}

      {/* Wide screens: the rail, beside the column on its reading side */}
      <nav
        aria-label={t("library_scenes")}
        className={cn(
          "fixed top-1/2 z-30 hidden w-48 -translate-y-1/2 transition-opacity duration-500 motion-reduce:transition-none xl:block",
          "end-[calc(50%+386px)]",
          inBody ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <ol className='space-y-1'>
          {scenes.map((s, i) => {
            const active = i === current;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(event) => jump(event, s.id)}
                  aria-current={active ? "location" : undefined}
                  tabIndex={inBody ? undefined : -1}
                  className={cn(
                    focusClasses,
                    "group flex min-h-9 items-center gap-3 transition-colors",
                    active ? "text-[#D4AF37]" : "text-[#9C9588]/70 hover:text-[#EDE6D8]"
                  )}
                >
                  <span
                    aria-hidden='true'
                    className={cn("h-px transition-all", active ? "w-6 bg-[#D4AF37]" : "w-3 bg-[#9C9588]/40")}
                  />
                  <span className='font-sans text-[11px] font-semibold tracking-[0.22em]'>{padNumber(s.number)}</span>
                  <span {...langProps} className={cn("truncate", lang === "he" ? "lib-he text-[15px]" : "text-[13px]")}>
                    {s.title}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Smaller screens: the current scene, in a slim line under the navbar */}
      <div
        aria-hidden='true'
        className={cn(
          "fixed inset-x-0 top-14 z-40 border-b border-[#D4AF37]/15 bg-[#060506]/85 backdrop-blur-sm transition-[opacity,transform] duration-300 motion-reduce:transition-none sm:top-16 xl:hidden",
          inBody ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
        )}
      >
        <div className='mx-auto flex h-9 max-w-[660px] items-center gap-3 px-6 text-[#D4AF37]'>
          <span className='font-sans text-[11px] font-semibold tracking-[0.22em]'>
            {scene && padNumber(scene.number)}
          </span>
          <span {...langProps} className={cn("truncate", lang === "he" ? "lib-he text-[14px]" : "text-[12px]")}>
            {scene?.title}
          </span>
        </div>
      </div>
    </>
  );
}
