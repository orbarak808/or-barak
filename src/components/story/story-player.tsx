"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Headphones, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { sceneIndexAt } from "@/lib/stories/scenes";
import type { ResolvedScene, StoryData } from "@/lib/stories/types";
import { AMBIENT_SCENE, type StoryMode } from "./constants";
import { EndCard } from "./end-card";
import { setStoryWatchMode } from "./hide-on-story";
import { assistant, davidLibre, frankRuhl } from "./fonts";
import { MediaStage } from "./media-stage";
import { PlayerBar } from "./player-bar";
import { TextColumn } from "./text-column";
import { TitleCard } from "./title-card";
import { useStoryClock } from "./use-story-clock";
import { WatchOverlay } from "./watch-overlay";
import "./story.css";

// The scene editor exists only in development: in a production build this is
// null and the editor's module is never bundled
const SceneEditor =
  process.env.NODE_ENV === "development" ? dynamic(() => import("./editor/scene-editor"), { ssr: false }) : null;

const topButton =
  "inline-flex h-9 items-center gap-2 rounded-full bg-[#0C0907]/70 px-3.5 text-[13px] font-medium text-[#EDE3D2] backdrop-blur-md transition-colors hover:text-[#E2B86A] focus-visible:outline-2 focus-visible:outline-[#E2B86A]";

/**
 * One story, three ways in: read, listen (narration) or watch. A single
 * active-sentence index drives the highlight, the scene and the progress:
 * from the clock in Listen/Watch, from scroll position in Read.
 */
export function StoryPlayer({ story, editable = false }: { story: StoryData; editable?: boolean }) {
  const { meta, sentences, timings } = story;
  const [mode, setMode] = useState<StoryMode>(editable ? "read" : "title");
  const [scenes, setScenes] = useState<ResolvedScene[]>(story.scenes);
  const [previewSceneId, setPreviewSceneId] = useState<string | null>(null);
  const [readIndex, setReadIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const clock = useStoryClock({ timings, audioSrc: meta.audio });
  const { seek, play, pause, ended } = clock;

  const activeIndex = mode === "read" ? readIndex : clock.activeIndex;

  // Watch is full-screen: the site's navbar and footer step aside for it
  useEffect(() => {
    setStoryWatchMode(mode === "watch");
    return () => setStoryWatchMode(false);
  }, [mode]);

  // Before the first scene (and with no scenes at all) the ambient lamp plays
  const stageScenes = useMemo(
    () => (scenes[0]?.start === 0 ? scenes : [AMBIENT_SCENE, ...scenes]),
    [scenes]
  );
  const previewIndex = previewSceneId ? stageScenes.findIndex((s) => s.id === previewSceneId) : -1;
  const sceneIndex = previewIndex >= 0 ? previewIndex : Math.max(sceneIndexAt(stageScenes, activeIndex), 0);
  const scene = stageScenes[sceneIndex];
  const nextScene = stageScenes[sceneIndex + 1];
  const sceneWindow: [number, number] = [
    timings[scene.start][0],
    nextScene ? timings[nextScene.start - 1][1] : timings[timings.length - 1][1]
  ];

  // After a mode switch, put this sentence in the upper third of the page
  const scrollTarget = useRef<number | null>(null);
  useEffect(() => {
    const index = scrollTarget.current;
    if (index === null) return;
    scrollTarget.current = null;
    if (index === 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (!el) return;
    const top = el.getClientRects()[0]?.top ?? 0;
    window.scrollTo({ top: window.scrollY + top - window.innerHeight * 0.3, behavior: "instant" });
  }, [mode]);

  const go = useCallback(
    (next: StoryMode, { from, scrollTo }: { from?: number; scrollTo?: number } = {}) => {
      if (from !== undefined) seek(timings[from][0]);
      if (scrollTo !== undefined) scrollTarget.current = scrollTo;
      if (next === "listen" || next === "watch") play();
      else pause();
      setMode(next);
    },
    [seek, play, pause, timings]
  );

  const listen = (from?: number) => go("listen", { from, scrollTo: from ?? clock.activeIndex });
  const watch = (from?: number) => go("watch", { from });
  const readOnly = () => {
    setReadIndex(clock.activeIndex);
    go("read", { scrollTo: clock.activeIndex });
  };
  const toTitle = () => go("title", { scrollTo: 0 });
  const replay = () => {
    seek(0);
    setReadIndex(0);
    scrollTarget.current = 0;
    if (mode === "read") window.scrollTo({ top: 0, behavior: "instant" });
    else play();
  };

  const onSeekSentence = useCallback((index: number) => seek(timings[index][0]), [seek, timings]);

  // Listen: when the narration ends, bring the end card into view
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode === "listen" && ended) {
      endRef.current?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "center" });
    }
  }, [mode, ended, reducedMotion]);

  return (
    <div
      lang={meta.lang}
      dir={meta.dir}
      className={cn(
        frankRuhl.variable,
        davidLibre.variable,
        assistant.variable,
        "story-root relative -mt-14 min-h-svh sm:-mt-16"
      )}
    >
      {mode === "title" && (
        <TitleCard
          story={story}
          onListen={() => listen(clock.ended ? 0 : undefined)}
          onWatch={() => watch(clock.ended ? 0 : undefined)}
          onRead={() => go("read", { scrollTo: 0 })}
        />
      )}

      {(mode === "read" || mode === "listen") && (
        <>
          <div className='relative lg:flex lg:items-start'>
            <div className='story-column-bg relative z-10 lg:w-[46%] lg:max-w-[640px] lg:shrink-0'>
              <TextColumn
                sentences={sentences}
                timings={timings}
                scenes={stageScenes}
                mode={mode}
                activeIndex={activeIndex}
                clock={clock}
                reducedMotion={reducedMotion}
                editing={editable && mode === "read"}
                onReadIndex={setReadIndex}
                onSeekSentence={onSeekSentence}
                end={
                  <div ref={endRef}>
                    <EndCard
                      title={meta.title}
                      author={meta.author}
                      onReplay={replay}
                      className='mt-24 min-h-[55svh] border-t border-[#E2B86A]/10 pt-16'
                    />
                  </div>
                }
                overlay={
                  editable && SceneEditor && mode === "read" ? (
                    <SceneEditor
                      slug={story.slug}
                      sentences={sentences}
                      scenes={scenes}
                      savedScenes={story.scenes}
                      onChange={setScenes}
                      onPreviewScene={setPreviewSceneId}
                      onPlayFrom={(index: number) => watch(index)}
                    />
                  ) : null
                }
              />
            </div>
            <MediaStage
              className='fixed inset-0 z-0 lg:sticky lg:inset-auto lg:top-0 lg:h-svh lg:min-w-0 lg:flex-1'
              scene={scene}
              nextScene={nextScene}
              sceneWindow={sceneWindow}
              clock={clock}
              clocked={mode === "listen"}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Phones: the text scrolls under the controls, so they get a fade */}
          <div
            aria-hidden='true'
            className='pointer-events-none fixed inset-x-0 top-0 z-30 h-36 bg-gradient-to-b from-[#0C0907] via-[#0C0907]/80 to-transparent lg:hidden'
          />
          <div className='fixed top-[4.5rem] end-4 z-40 flex items-center gap-2 sm:top-20'>
            {mode === "read" && (
              <button type='button' onClick={() => listen(readIndex)} className={topButton}>
                <Headphones className='size-4' strokeWidth={1.75} aria-hidden='true' />
                האזנה
              </button>
            )}
            <button
              type='button'
              onClick={() => watch(mode === "read" ? readIndex : undefined)}
              className={topButton}
            >
              <Play className='size-3.5' strokeWidth={1.75} aria-hidden='true' />
              צפייה
            </button>
            <button
              type='button'
              onClick={toTitle}
              aria-label='חזרה לשער הסיפור'
              className={cn(topButton, "w-9 justify-center px-0")}
            >
              <X className='size-4' strokeWidth={1.75} />
            </button>
          </div>

          {mode === "listen" && (
            <PlayerBar clock={clock} title={meta.title} narrator={meta.narrator} onReadOnly={readOnly} />
          )}
        </>
      )}

      {mode === "watch" && (
        <WatchOverlay
          title={meta.title}
          author={meta.author}
          narrator={meta.narrator}
          sentences={sentences}
          timings={timings}
          scene={scene}
          nextScene={nextScene}
          sceneWindow={sceneWindow}
          activeIndex={activeIndex}
          clock={clock}
          reducedMotion={reducedMotion}
          onExit={toTitle}
          onReadOnly={readOnly}
          onReplay={replay}
        />
      )}
    </div>
  );
}
