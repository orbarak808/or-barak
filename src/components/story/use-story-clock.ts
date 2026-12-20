"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sentenceIndexAt } from "@/lib/stories/lookup";

export type ClockSource = "pending" | "audio" | "simulated";
type Listener = (time: number) => void;

// How often the `time` state (time readouts) updates; per-frame consumers
// (progress fill, motion, letter reveal) use subscribe() instead
const TIME_STATE_STEP = 0.25;

/**
 * The story's one clock. Plays the narration when meta.audio loads, and
 * otherwise runs a simulated clock (performance.now() based) over the
 * timings, so Listen and Watch work before any recording exists. Callers
 * can't tell the two apart beyond `source`.
 */
export function useStoryClock({
  timings,
  audioSrc
}: {
  timings: [number, number][];
  audioSrc?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initialSource: ClockSource = audioSrc ? "pending" : "simulated";
  const sourceRef = useRef<ClockSource>(initialSource);
  const [source, setSourceState] = useState<ClockSource>(initialSource);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);

  // Simulated clock: `base` seconds at performance.now() == `at`
  const sim = useRef({ base: 0, at: 0, rate: 1, running: false });
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rate, setRateState] = useState(1);
  const [time, setTime] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(0);
  const timeStateRef = useRef(0);
  const listeners = useRef(new Set<Listener>());

  const simDuration = timings[timings.length - 1][1] + 0.6;
  const duration = source === "audio" && audioDuration ? audioDuration : simDuration;
  const durationRef = useRef(duration);
  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const setSource = useCallback((next: ClockSource) => {
    sourceRef.current = next;
    setSourceState(next);
  }, []);

  const getTime = useCallback(() => {
    const audio = audioRef.current;
    if (sourceRef.current === "audio" && audio) return audio.currentTime;
    const s = sim.current;
    return s.running ? s.base + ((performance.now() - s.at) / 1000) * s.rate : s.base;
  }, []);

  /** Pushes a time to everything that follows the clock */
  const publish = useCallback(
    (t: number, force = false) => {
      const index = sentenceIndexAt(timings, t);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActiveIndex(index);
      }
      if (force || Math.abs(t - timeStateRef.current) >= TIME_STATE_STEP) {
        timeStateRef.current = t;
        setTime(t);
      }
      listeners.current.forEach((fn) => fn(t));
    },
    [timings]
  );

  // The narration, if there is one. A missing file (404) or an unplayable
  // one falls back to the simulated clock.
  useEffect(() => {
    if (!audioSrc) return;
    const audio = new Audio();
    audio.preload = "metadata";
    const onMeta = () => {
      // Pick up wherever the clock was while the file was loading
      audio.currentTime = sim.current.base;
      setSource("audio");
      setAudioDuration(audio.duration);
    };
    const onError = () => {
      if (sourceRef.current !== "simulated") {
        sim.current.base = audio.currentTime || sim.current.base;
        setSource("simulated");
      }
    };
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("error", onError);
    audio.src = audioSrc;
    audioRef.current = audio;
    return () => {
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [audioSrc, setSource]);

  const startSim = useCallback(() => {
    sim.current = { ...sim.current, at: performance.now(), running: true };
  }, []);

  const pause = useCallback(() => {
    const t = getTime();
    audioRef.current?.pause();
    sim.current = { ...sim.current, base: t, running: false };
    setPlaying(false);
    publish(t, true);
  }, [getTime, publish]);

  const play = useCallback(() => {
    if (getTime() >= durationRef.current - 0.05) {
      sim.current.base = 0;
      if (audioRef.current) audioRef.current.currentTime = 0;
    }
    setEnded(false);
    setPlaying(true);
    const audio = audioRef.current;
    if (audio && sourceRef.current !== "simulated") {
      audio.playbackRate = sim.current.rate;
      if (sourceRef.current === "pending") audio.currentTime = sim.current.base;
      audio.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError" || error.name === "AbortError") {
          if (error.name === "NotAllowedError") setPlaying(false);
          return;
        }
        // No usable file: carry on with the simulated clock
        sim.current.base = audio.currentTime || sim.current.base;
        setSource("simulated");
        startSim();
      });
    } else {
      startSim();
    }
  }, [getTime, setSource, startSim]);

  const seek = useCallback(
    (t: number) => {
      const clamped = Math.min(Math.max(t, 0), durationRef.current);
      const audio = audioRef.current;
      if (audio && sourceRef.current === "audio") audio.currentTime = clamped;
      sim.current = { ...sim.current, base: clamped, at: performance.now() };
      setEnded(false);
      publish(clamped, true);
    },
    [publish]
  );

  const setRate = useCallback(
    (next: number) => {
      sim.current = { ...sim.current, base: getTime(), at: performance.now(), rate: next };
      if (audioRef.current) audioRef.current.playbackRate = next;
      setRateState(next);
    },
    [getTime]
  );

  // The frame loop runs only while playing
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const t = getTime();
      const audio = audioRef.current;
      const done =
        sourceRef.current === "audio" && audio ? audio.ended : t >= durationRef.current;
      if (done) {
        audio?.pause();
        sim.current = { ...sim.current, base: durationRef.current, running: false };
        publish(durationRef.current, true);
        setPlaying(false);
        setEnded(true);
        return;
      }
      publish(t);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, getTime, publish]);

  const subscribe = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    fn(getTime());
    return () => {
      listeners.current.delete(fn);
    };
  }, [getTime]);

  return useMemo(
    () => ({
      time,
      duration,
      playing,
      ended,
      rate,
      activeIndex,
      source,
      simulated: source === "simulated",
      play,
      pause,
      seek,
      setRate,
      getTime,
      subscribe
    }),
    [time, duration, playing, ended, rate, activeIndex, source, play, pause, seek, setRate, getTime, subscribe]
  );
}

export type StoryClock = ReturnType<typeof useStoryClock>;
