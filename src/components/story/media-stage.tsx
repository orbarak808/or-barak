"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ResolvedScene, SceneMedia } from "@/lib/stories/types";
import { AMBIENT_SCENE, DEFAULT_DIM } from "./constants";
import type { StoryClock } from "./use-story-clock";

const CROSSFADE_SECONDS = 1.2;

function usePortrait() {
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(orientation: portrait)");
    const update = () => setPortrait(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return portrait;
}

function MediaView({
  media,
  ambient,
  portrait,
  reducedMotion
}: {
  media: SceneMedia;
  ambient: boolean;
  portrait: boolean;
  reducedMotion: boolean;
}) {
  if (media.type === "placeholder") {
    return (
      <div
        data-ambient={ambient || undefined}
        className='story-placeholder'
        style={{ "--tone": media.tone } as React.CSSProperties}
      />
    );
  }
  if (media.type === "image") {
    const src = (portrait && media.srcVertical) || media.src;
    // eslint-disable-next-line @next/next/no-img-element -- full-bleed scene media, sized by the stage
    return <img src={src} alt='' className='absolute inset-0 size-full object-cover' />;
  }
  if (media.type === "video") {
    if (reducedMotion) {
      // eslint-disable-next-line @next/next/no-img-element -- poster instead of video
      return <img src={media.poster} alt='' className='absolute inset-0 size-full object-cover' />;
    }
    return (
      <video
        key={(portrait && media.srcVertical) || media.src}
        src={(portrait && media.srcVertical) || media.src}
        poster={media.poster}
        muted
        playsInline
        loop
        autoPlay
        preload='auto'
        className='absolute inset-0 size-full object-cover'
      />
    );
  }
  return null;
}

/**
 * pushIn / drift, driven by the clock across the scene's real duration so the
 * movement lands with the voice. Without a running clock (Read mode) it falls
 * back to a slow CSS animation.
 */
function SceneLayer({
  scene,
  window: sceneWindow,
  clock,
  clocked,
  portrait,
  reducedMotion
}: {
  scene: ResolvedScene;
  window: [number, number];
  clock: StoryClock;
  clocked: boolean;
  portrait: boolean;
  reducedMotion: boolean;
}) {
  const motionRef = useRef<HTMLDivElement>(null);
  const motionKind = reducedMotion ? "none" : (scene.motion ?? "none");
  const [start, end] = sceneWindow;

  const { subscribe } = clock;
  useEffect(() => {
    if (!clocked || motionKind === "none") return;
    return subscribe((t) => {
      const el = motionRef.current;
      if (!el) return;
      const p = Math.min(Math.max((t - start) / Math.max(end - start, 1), 0), 1);
      el.style.transform =
        motionKind === "pushIn"
          ? `scale(${1 + 0.08 * p})`
          : `scale(1.06) translate3d(${1.5 - 3 * p}%, ${0.8 - 1.6 * p}%, 0)`;
    });
  }, [subscribe, clocked, motionKind, start, end]);

  // Intertitles are pure black whatever media the scene names
  const media: SceneMedia = scene.layout === "intertitle" ? { type: "none" } : scene.media;
  const label = media.type === "placeholder" ? media.label : null;
  return (
    <>
      <div
        ref={motionRef}
        className={cn(
          "absolute inset-0 overflow-hidden",
          !clocked && motionKind !== "none" && `story-motion-${motionKind}`
        )}
      >
        <MediaView
          media={media}
          ambient={scene.id === AMBIENT_SCENE.id}
          portrait={portrait}
          reducedMotion={reducedMotion}
        />
      </div>
      <div
        aria-hidden='true'
        className='absolute inset-0 bg-[#070504]'
        style={{ opacity: media.type === "none" ? 1 : (scene.dim ?? DEFAULT_DIM) }}
      />
      {label && (
        <span className='absolute bottom-3 end-3 z-10 font-mono text-[10px] tracking-wide text-[#EDE3D2]/45'>
          <bdi dir='ltr'>
            <bdi>{label}</bdi> · placeholder
          </bdi>
        </span>
      )}
    </>
  );
}

/** Starts fetching the next scene's media before it's needed */
function Preload({ media, portrait }: { media?: SceneMedia; portrait: boolean }) {
  const src =
    media && (media.type === "image" || media.type === "video")
      ? (portrait && media.srcVertical) || media.src
      : null;
  useEffect(() => {
    if (!src || media?.type !== "image") return;
    const img = new Image();
    img.src = src;
    img.decode().catch(() => {});
  }, [src, media?.type]);
  if (!src || media?.type !== "video") return null;
  return <video src={src} muted playsInline preload='auto' className='hidden' aria-hidden='true' />;
}

/**
 * The picture behind the story. Two stacked layers crossfade on a scene
 * change; only the current scene and the next one's preload are mounted.
 * Fixed dimensions from its container, so nothing shifts as media loads.
 */
export function MediaStage({
  scene,
  nextScene,
  sceneWindow,
  clock,
  clocked,
  reducedMotion,
  className
}: {
  scene: ResolvedScene;
  nextScene?: ResolvedScene;
  sceneWindow: [number, number];
  clock: StoryClock;
  /** Motion follows the clock (Listen/Watch) rather than wall time */
  clocked: boolean;
  reducedMotion: boolean;
  className?: string;
}) {
  const portrait = usePortrait();
  return (
    <div className={cn("overflow-hidden bg-[#0C0907]", className)} aria-hidden='true'>
      <AnimatePresence initial={false}>
        <motion.div
          key={scene.id}
          className='absolute inset-0'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : CROSSFADE_SECONDS, ease: "easeInOut" }}
        >
          <SceneLayer
            scene={scene}
            window={sceneWindow}
            clock={clock}
            clocked={clocked}
            portrait={portrait}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </AnimatePresence>
      <Preload media={nextScene?.media} portrait={portrait} />
    </div>
  );
}
