"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { TONES, isTone } from "@/lib/library/tones";
import type { RecordingScript, RecordingStatus, ScriptSentence } from "@/lib/library/recording";
import { RECORDING_SAMPLE_RATE, encodeWav24 } from "@/lib/library/wav";
import { formatTime } from "@/lib/stories/lookup";
import { labelClasses, padNumber } from "../styles";
import { LevelMeter } from "./level-meter";
import { Microphone, listInputs } from "./microphone";
import * as store from "./take-store";

/** Wall-clock time for take ids; only ever called from event handlers */
const timestamp = () => Date.now();

const DEVICE_KEY = "recording-room:device";
const TEST_SECONDS = 5;
const ROOM_TONE_SECONDS = 10;
const MAX_TAKES = 3;
/** Samples per IndexedDB write while recording (~2 s) */
const LIVE_BATCH = RECORDING_SAMPLE_RATE * 2;

type Mode = "idle" | "countdown" | "recording" | "paused" | "playback";
type Mark = { id: string; text: string; frame: number };

const buttonClasses =
  "inline-flex min-h-10 items-center gap-2 border border-[#EDE6D8]/20 px-4 text-[13px] text-[#EDE6D8] transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#EDE6D8]/20 disabled:hover:text-[#EDE6D8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]";
const goldButtonClasses = cn(buttonClasses, "border-[#D4AF37]/60 text-[#D4AF37]");

function wavBlob(samples: Float32Array) {
  return new Blob([encodeWav24(samples) as Uint8Array<ArrayBuffer>], { type: "audio/wav" });
}

/**
 * The recording room (development only). Setup first: microphone, levels, a
 * test and the room tone. Then the room: the piece as a teleprompter, one
 * scene at a time, recorded from the keyboard, with a mark at the end of
 * every sentence. Finish joins the chosen takes and builds the narration.
 */
export function RecordingRoom({ script, initialStatus }: { script: RecordingScript; initialStatus: RecordingStatus }) {
  const pieceKey = `${script.collection}/${script.piece}`;
  const api = `/api/library/${script.collection}/${script.piece}/record`;
  const pagePath = `/library/${script.collection}/${script.piece}`;

  const [step, setStep] = useState<"setup" | "room">("setup");
  const [status, setStatus] = useState(initialStatus);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, setPending] = useState<store.PendingTake[]>([]);

  // --- microphone ---
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [mic, setMic] = useState<Microphone | null>(null);
  const micRef = useRef<Microphone | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const say = useCallback((text: string, error = false) => setNotice({ text, error }), []);

  const refresh = useCallback(async () => {
    const response = await fetch(`${api}?status`, { cache: "no-store" });
    if (response.ok) setStatus((await response.json()) as RecordingStatus);
  }, [api]);

  const post = useCallback(
    async (fields: Record<string, string | Blob>, fileName?: string) => {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) {
        if (value instanceof Blob) form.append(key, value, fileName ?? "audio.wav");
        else form.append(key, value);
      }
      const response = await fetch(api, { method: "POST", body: form });
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) throw new Error(String(data.error ?? `Request failed (${response.status})`));
      return data;
    },
    [api]
  );

  const allow = async () => {
    setMicError(null);
    try {
      const inputs = await listInputs();
      setDevices(inputs);
      const saved = localStorage.getItem(DEVICE_KEY);
      const pick = inputs.find((d) => d.deviceId === saved) ?? inputs.find((d) => d.deviceId === "default") ?? inputs[0];
      if (pick) await openDevice(pick.deviceId);
    } catch (error) {
      setMicError(error instanceof Error ? error.message : String(error));
    }
  };

  const openDevice = async (id: string) => {
    micRef.current?.close();
    micRef.current = null;
    setMic(null);
    setDeviceId(id);
    localStorage.setItem(DEVICE_KEY, id);
    try {
      const opened = await Microphone.open(id);
      micRef.current = opened;
      setMic(opened);
    } catch (error) {
      setMicError(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => () => micRef.current?.close(), []);

  // --- takes that never reached the disk ---
  const uploadPending = useCallback(
    async (take: store.PendingTake) => {
      await post({ action: "take", scene: String(take.scene), marks: take.marks, file: take.wav });
      await store.deletePending(take.id);
    },
    [post]
  );

  const flushPending = useCallback(async () => {
    const list = await store.listPending(pieceKey);
    let failed = 0;
    for (const take of list) {
      try {
        await uploadPending(take);
      } catch (error) {
        failed++;
        say(`A take of scene ${take.scene} is safe in this browser but not saved to disk yet: ${(error as Error).message}`, true);
      }
    }
    setPending(await store.listPending(pieceKey));
    await refresh();
    return failed;
  }, [pieceKey, refresh, say, uploadPending]);

  // On load: restore takes that were recording when the page went away, then
  // save anything still waiting
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const recovered = await store.recoverLive(pieceKey);
      for (const { take, samples } of recovered) {
        if (samples.length) {
          await store.putPending({
            id: take.id,
            piece: pieceKey,
            scene: take.scene,
            wav: wavBlob(samples),
            marks: JSON.stringify({
              sampleRate: take.sampleRate,
              frames: samples.length,
              recordedAt: take.recordedAt,
              device: take.device,
              marks: take.marks.filter((m) => m.frame <= samples.length)
            }),
            createdAt: timestamp()
          });
        }
        await store.liveEnd(take.id);
        if (!cancelled && samples.length) {
          say(`Restored an interrupted take of scene ${take.scene} (${formatTime(samples.length / take.sampleRate)}).`);
        }
      }
      if (!cancelled) await flushPending();
    })().catch((error: unknown) => say(`Couldn't read the takes kept in this browser: ${String(error)}`, true));
    return () => {
      cancelled = true;
    };
  }, [flushPending, pieceKey, say]);

  // --- setup: test and room tone ---
  const [setupBusy, setSetupBusy] = useState<null | "test" | "roomtone">(null);
  const [countdownLeft, setCountdownLeft] = useState(0);
  const [testUrl, setTestUrl] = useState<string | null>(null);

  const recordFor = async (seconds: number) => {
    const m = micRef.current!;
    m.start();
    for (let left = seconds; left > 0; left--) {
      setCountdownLeft(left);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setCountdownLeft(0);
    return m.stop();
  };

  const runTest = async () => {
    if (!micRef.current) return;
    setSetupBusy("test");
    try {
      const samples = await recordFor(TEST_SECONDS);
      if (testUrl) URL.revokeObjectURL(testUrl);
      setTestUrl(URL.createObjectURL(wavBlob(samples)));
    } finally {
      setSetupBusy(null);
    }
  };

  const runRoomTone = async () => {
    if (!micRef.current) return;
    setSetupBusy("roomtone");
    try {
      const samples = await recordFor(ROOM_TONE_SECONDS);
      await post({ action: "roomtone", file: wavBlob(samples) });
      await refresh();
      say("Room tone saved with the masters.");
    } catch (error) {
      say(`Room tone: ${(error as Error).message}`, true);
    } finally {
      setSetupBusy(null);
    }
  };

  // --- the room ---
  const [sceneIndex, setSceneIndex] = useState(() => {
    const first = initialStatus.scenes.findIndex((s) => s.kept === null);
    return first === -1 ? 0 : first;
  });
  const scene = script.scenes[sceneIndex];
  const sceneStatus = status.scenes[sceneIndex];
  const [mode, setMode] = useState<Mode>("idle");
  const modeRef = useRef<Mode>("idle");
  const setModeBoth = (next: Mode) => {
    modeRef.current = next;
    setMode(next);
  };
  const [marks, setMarks] = useState<Mark[]>([]);
  const marksRef = useRef<Mark[]>([]);
  const [count, setCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playIndex, setPlayIndex] = useState(-1);
  const [selected, setSelected] = useState(0);
  const live = useRef<{ id: string; seq: number; batch: Float32Array[]; batched: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playStop = useRef<number | null>(null);

  const sceneTakes = sceneStatus?.takes ?? [];
  const scenePending = pending.filter((p) => p.scene === sceneIndex + 1);
  const takesFull = sceneTakes.length + scenePending.length >= MAX_TAKES;

  const setMarksBoth = (next: Mark[]) => {
    marksRef.current = next;
    setMarks(next);
    if (live.current) void store.liveMarks(live.current.id, next);
  };

  const startTake = async () => {
    const m = micRef.current;
    if (!m || modeRef.current !== "idle") return;
    if (takesFull) {
      say(`Scene ${sceneIndex + 1} has ${MAX_TAKES} takes. Discard one to record another.`, true);
      return;
    }
    setNotice(null);
    setModeBoth("countdown");
    for (const n of [3, 2, 1]) {
      setCount(n);
      await new Promise((r) => setTimeout(r, 1000));
      if ((modeRef.current as Mode) !== "countdown") return; // cancelled
    }
    setCount(0);
    setMarksBoth([]);
    setElapsed(0);
    const id = `${pieceKey}#${sceneIndex + 1}#${timestamp()}`;
    live.current = { id, seq: 0, batch: [], batched: 0 };
    await store.liveStart({
      id,
      piece: pieceKey,
      scene: sceneIndex + 1,
      sampleRate: m.context.sampleRate,
      device: m.info.label,
      recordedAt: new Date().toISOString(),
      marks: []
    });
    m.start((chunk) => {
      const l = live.current;
      if (!l) return;
      l.batch.push(chunk);
      l.batched += chunk.length;
      if (l.batched >= LIVE_BATCH) {
        const data = new Float32Array(l.batched);
        let at = 0;
        for (const c of l.batch) {
          data.set(c, at);
          at += c.length;
        }
        l.batch = [];
        l.batched = 0;
        void store.liveChunk(l.id, l.seq++, data);
      }
    });
    setModeBoth("recording");
  };

  const markSentence = async () => {
    const m = micRef.current;
    if (!m || modeRef.current !== "recording") return;
    const index = marksRef.current.length;
    const sentence = scene.sentences[index];
    if (!sentence) return;
    // Reserve the slot now so fast presses stay in order
    const placeholder: Mark = { id: sentence.id, text: sentence.text, frame: -1 };
    marksRef.current = [...marksRef.current, placeholder];
    const frame = await m.mark();
    const next = marksRef.current.map((mark) => (mark === placeholder ? { ...mark, frame } : mark));
    setMarksBoth(next);
  };

  const undoMark = () => {
    if (modeRef.current !== "recording" && modeRef.current !== "paused") return;
    if (!marksRef.current.length) return;
    setMarksBoth(marksRef.current.slice(0, -1));
  };

  const togglePause = () => {
    const m = micRef.current;
    if (!m) return;
    if (modeRef.current === "recording") {
      m.pause();
      setModeBoth("paused");
    } else if (modeRef.current === "paused") {
      m.resume();
      setModeBoth("recording");
    }
  };

  const stopTake = async () => {
    const m = micRef.current;
    if (!m || (modeRef.current !== "recording" && modeRef.current !== "paused")) return;
    setModeBoth("idle");
    const samples = await m.stop();
    const l = live.current;
    live.current = null;
    const finalMarks = marksRef.current.filter((mark) => mark.frame >= 0);
    const take: store.PendingTake = {
      id: l?.id ?? `${pieceKey}#${sceneIndex + 1}#${timestamp()}`,
      piece: pieceKey,
      scene: sceneIndex + 1,
      wav: wavBlob(samples),
      marks: JSON.stringify({
        sampleRate: m.context.sampleRate,
        frames: samples.length,
        recordedAt: new Date().toISOString(),
        device: m.info.label,
        marks: finalMarks
      }),
      createdAt: timestamp()
    };
    // Safe in the browser first, then on disk
    await store.putPending(take);
    if (l) await store.liveEnd(l.id);
    setPending(await store.listPending(pieceKey));
    const complete = finalMarks.length === scene.sentences.length;
    const failed = await flushPending();
    if (!failed) {
      say(
        complete
          ? `Take saved: ${formatTime(samples.length / m.context.sampleRate)}, every sentence marked. Play it back, keep it, or press R to redo.`
          : `Take saved, but only ${finalMarks.length} of ${scene.sentences.length} sentences are marked.`
      );
    }
  };

  // Elapsed time while recording
  useEffect(() => {
    if (mode !== "recording") return;
    const timer = setInterval(() => setElapsed((e) => e + 0.2), 200);
    return () => clearInterval(timer);
  }, [mode]);

  // --- playback (a take, with its marks) ---
  const stopPlayback = useCallback(() => {
    audioRef.current?.pause();
    if (playStop.current) cancelAnimationFrame(playStop.current);
    playStop.current = null;
    setPlayIndex(-1);
    if (modeRef.current === "playback") setModeBoth("idle");
  }, []);

  const play = (src: string, ends: number[], from = 0, until?: number) => {
    stopPlayback();
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    // An event handler driving a media element, not render-time state
    // eslint-disable-next-line react-hooks/immutability
    audio.src = src;
    audio.currentTime = from;
    setModeBoth("playback");
    void audio.play().catch((error: unknown) => {
      say(`Playback failed: ${String(error)}`, true);
      stopPlayback();
    });
    const tick = () => {
      const t = audio.currentTime;
      const index = ends.findIndex((end) => t < end);
      setPlayIndex(index === -1 ? ends.length : index);
      if (audio.ended || (until !== undefined && t >= until)) {
        stopPlayback();
        return;
      }
      playStop.current = requestAnimationFrame(tick);
    };
    playStop.current = requestAnimationFrame(tick);
  };

  const takeUrl = (take: number) => `${api}?file=take&scene=${sceneIndex + 1}&take=${take}`;

  const keep = async (take: number) => {
    try {
      await post({ action: "keep", scene: String(sceneIndex + 1), take: String(take) });
      await refresh();
      say(`Take ${take} is scene ${sceneIndex + 1}'s chosen take.`);
    } catch (error) {
      say((error as Error).message, true);
    }
  };

  const discard = async (take: number) => {
    try {
      await post({ action: "discard", scene: String(sceneIndex + 1), take: String(take) });
      await refresh();
      say(`Take ${take} moved to recording/takes/discarded/.`);
    } catch (error) {
      say((error as Error).message, true);
    }
  };

  const goToScene = (index: number) => {
    if (modeRef.current !== "idle" && modeRef.current !== "playback") return;
    stopPlayback();
    setSceneIndex(Math.max(0, Math.min(script.scenes.length - 1, index)));
    setMarksBoth([]);
    setSelected(0);
  };

  // --- keyboard ---
  const handlers = useRef({ startTake, markSentence, undoMark, togglePause, stopTake, stopPlayback, goToScene });
  useEffect(() => {
    handlers.current = { startTake, markSentence, undoMark, togglePause, stopTake, stopPlayback, goToScene };
  });
  useEffect(() => {
    if (step !== "room") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, select, textarea")) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const h = handlers.current;
      const m = modeRef.current;
      const key = event.key;
      if (key === " " || key === "ArrowDown") {
        event.preventDefault();
        void h.markSentence();
      } else if (key === "ArrowUp" || key === "Backspace") {
        event.preventDefault();
        h.undoMark();
      } else if (key === "r" || key === "R") {
        if (m === "playback") h.stopPlayback();
        void h.startTake();
      } else if (key === "p" || key === "P") {
        h.togglePause();
      } else if (key === "Escape" || key === "s" || key === "S") {
        if (m === "countdown") {
          setModeBoth("idle");
          setCount(0);
        } else if (m === "playback") h.stopPlayback();
        else void h.stopTake();
      } else if (key === "[" || key === "]") {
        h.goToScene(sceneIndex + (key === "]" ? 1 : -1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, sceneIndex]);

  // Full screen: the page under the room doesn't scroll
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // --- finishing and the cleanup round trip ---
  const [working, setWorking] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [finishLog, setFinishLog] = useState<string | null>(null);
  const ready = status.scenes.filter((s, i) => {
    const kept = s.takes.find((t) => t.take === s.kept);
    return kept && kept.marked === script.scenes[i].sentences.length;
  }).length;

  const finish = async () => {
    setWorking("Joining the takes and building the narration…");
    try {
      const result = (await post({ action: "finish" })) as {
        master: number;
        encoder: string | null;
        warning?: string;
        build?: string;
      };
      await refresh();
      setFinishLog(result.build ?? null);
      setPanel(true);
      say(
        result.warning
          ? `Master saved (${formatTime(result.master)}). ${result.warning}`
          : `Done: master ${formatTime(result.master)}, narration.m4a made with ${result.encoder}. Listen on the reading page.`,
        Boolean(result.warning)
      );
    } catch (error) {
      say((error as Error).message, true);
    } finally {
      setWorking(null);
    }
  };

  const importFile = async (file: File) => {
    setWorking("Checking the cleaned file…");
    try {
      const result = (await post({ action: "import", file }, file.name)) as { master: number; duration: number };
      await refresh();
      say(
        `Cleaned file saved (${result.duration.toFixed(2)} s against the master's ${result.master.toFixed(2)} s). Compare it below, then use it.`
      );
    } catch (error) {
      say((error as Error).message, true);
    } finally {
      setWorking(null);
    }
  };

  const useSourceFile = async (source: "master" | "enhanced") => {
    setWorking(source === "enhanced" ? "Encoding the cleaned file…" : "Encoding the original master…");
    try {
      await post({ action: "use", source });
      await refresh();
      say(source === "enhanced" ? "The site now plays the cleaned narration." : "The site plays the original master again.");
    } catch (error) {
      say((error as Error).message, true);
    } finally {
      setWorking(null);
    }
  };

  // --- what the teleprompter shows ---
  const recordingNow = mode === "recording" || mode === "paused" || mode === "countdown";
  const current =
    mode === "playback" && playIndex >= 0
      ? playIndex
      : recordingNow
        ? Math.min(marks.length, scene.sentences.length - 1)
        : selected;
  const allMarked = recordingNow && marks.length >= scene.sentences.length;
  const sentenceTimings = status.timings;

  const abPlay = (source: "master" | "enhanced") => {
    const sentence = scene.sentences[selected];
    const timing = sentence && sentenceTimings?.[sentence.id];
    if (!timing) return;
    const ends = scene.sentences.map((s) => sentenceTimings?.[s.id]?.[1] ?? 0);
    play(`${api}?file=${source}`, ends, Math.max(0, timing[0] - 0.15), timing[1] + 0.3);
  };

  const tone = isTone(scene?.tone) ? scene.tone : null;

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#060506] text-[#EDE6D8]" style={{ fontFamily: "var(--font-sans)" }}>
      {/* The scene's light */}
      {Object.entries(TONES).map(([name, t]) => (
        <div
          key={name}
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1500ms] motion-reduce:transition-none"
          style={{
            opacity: step === "room" && tone === name ? 1 : 0,
            background: `radial-gradient(60% 50% at 50% 20%, ${t.primary}, transparent 70%), radial-gradient(45% 45% at 85% 85%, ${t.secondary}, transparent 70%)`,
            filter: "blur(30px)"
          }}
        />
      ))}

      {step === "setup" ? (
        <Setup
          script={script}
          status={status}
          devices={devices}
          deviceId={deviceId}
          mic={mic}
          micError={micError}
          busy={setupBusy}
          countdown={countdownLeft}
          testUrl={testUrl}
          pagePath={pagePath}
          onAllow={allow}
          onDevice={openDevice}
          onTest={runTest}
          onRoomTone={runRoomTone}
          onEnter={() => setStep("room")}
          notice={notice}
        />
      ) : (
        <>
          {/* Top: the piece, the scenes, finishing */}
          <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-6 px-8 pt-6">
            <div className="min-w-0">
              <button type="button" className={cn(labelClasses, "text-[#9C9588] hover:text-[#D4AF37]")} onClick={() => setStep("setup")} disabled={recordingNow}>
                ← Setup
              </button>
              <p className="mt-2 truncate text-[15px] text-[#EDE6D8]/80">
                {script.title}
                <span className="text-[#9C9588]"> · recording room</span>
              </p>
            </div>
            <nav aria-label="Scenes" className="flex flex-wrap justify-center gap-1">
              {script.scenes.map((s, i) => {
                const st = status.scenes[i];
                const kept = st?.takes.find((t) => t.take === st.kept);
                const done = kept && kept.marked === s.sentences.length;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goToScene(i)}
                    disabled={recordingNow}
                    aria-current={i === sceneIndex ? "step" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-2 border-b px-3 text-[13px] transition-colors",
                      i === sceneIndex ? "border-[#D4AF37] text-[#EDE6D8]" : "border-transparent text-[#9C9588] hover:text-[#EDE6D8]"
                    )}
                  >
                    <span className="tabular-nums text-[#D4AF37]/80">{padNumber(i + 1)}</span>
                    <span lang={script.lang} dir={script.dir}>{s.title}</span>
                    {done && <span className="text-[#D4AF37]" aria-label="ready">✓</span>}
                  </button>
                );
              })}
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              {status.master && (
                <button type="button" className={buttonClasses} onClick={() => setPanel(true)} disabled={recordingNow}>
                  Master
                </button>
              )}
              <button
                type="button"
                className={goldButtonClasses}
                onClick={finish}
                disabled={recordingNow || ready < script.scenes.length || Boolean(working)}
                title={ready < script.scenes.length ? "Every scene needs a chosen take with every sentence marked" : undefined}
              >
                Finish · {ready}/{script.scenes.length}
              </button>
            </div>
          </header>

          {notice && (
            <p
              role="status"
              className={cn(
                "absolute inset-x-0 top-[104px] z-10 mx-auto max-w-3xl whitespace-pre-line px-8 text-center text-[13px]",
                notice.error ? "text-[#ff8a7f]" : "text-[#D4AF37]/90"
              )}
            >
              {notice.text}
            </p>
          )}

          <Teleprompter
            sentences={scene.sentences}
            current={current}
            lang={script.lang}
            dir={script.dir}
            dimRead={recordingNow || mode === "playback"}
            onSelect={recordingNow ? undefined : setSelected}
            sceneKey={sceneIndex}
            // The master panel takes the right-hand side
            insetEnd={panel ? 480 : 0}
          />

          {/* Countdown */}
          {mode === "countdown" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#060506]/60" aria-live="assertive">
              <span className="font-serif text-[160px] leading-none text-[#D4AF37]">{count}</span>
            </div>
          )}

          {/* While recording: red dot, time, level */}
          {(mode === "recording" || mode === "paused") && mic && (
            <div className="absolute end-8 top-[150px] z-10 flex flex-col items-end gap-2" dir="ltr">
              <p className="flex items-center gap-2 text-[14px] tabular-nums">
                <span
                  className={cn("size-2.5 rounded-full bg-[#e5463b]", mode === "recording" ? "animate-pulse" : "opacity-40")}
                  aria-hidden
                />
                {mode === "paused" ? "Paused" : "Recording"} · {formatTime(elapsed)}
              </p>
              <p className="text-[12px] tabular-nums text-[#9C9588]">
                {marks.length} / {scene.sentences.length} marked
              </p>
              <LevelMeter analyser={mic.analyser} compact warnQuiet={mode === "recording"} />
              {allMarked && <p className="text-[12px] text-[#D4AF37]">Last sentence marked. Press S to stop.</p>}
            </div>
          )}

          {/* Bottom: keys, and this scene's takes */}
          <footer className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-8 px-8 pb-6">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px] text-[#9C9588]" aria-label="Keys">
              {[
                ["R", "record this scene (3-2-1)"],
                ["Space ↓", "end of sentence"],
                ["↑ ⌫", "undo the last mark"],
                ["P", "pause / resume"],
                ["S Esc", "stop"],
                ["[ ]", "previous / next scene"]
              ].map(([keys, what]) => (
                <div key={keys} className="contents">
                  <dt className="text-end tabular-nums text-[#EDE6D8]/80">{keys}</dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>

            <section aria-label="Takes" className="min-w-[340px] max-w-[460px]">
              <p className={cn(labelClasses, "mb-2 text-[#D4AF37]")}>
                Scene {padNumber(sceneIndex + 1)} · takes {sceneTakes.length + scenePending.length}/{MAX_TAKES}
              </p>
              {sceneTakes.length === 0 && scenePending.length === 0 && (
                <p className="text-[13px] text-[#9C9588]">No takes yet. Press R when you&apos;re ready.</p>
              )}
              <ul className="space-y-1">
                {sceneTakes.map((t) => {
                  const kept = sceneStatus?.kept === t.take;
                  const complete = t.marked === t.total;
                  return (
                    <li key={t.take} className="flex items-center gap-2 text-[13px]">
                      <span className={cn("w-16 tabular-nums", kept ? "text-[#D4AF37]" : "text-[#EDE6D8]/80")}>
                        Take {t.take}
                      </span>
                      <span className="w-12 tabular-nums text-[#9C9588]">{formatTime(t.duration)}</span>
                      <span className={cn("w-20 tabular-nums", complete ? "text-[#9C9588]" : "text-[#e3a35a]")}>
                        {t.marked}/{t.total}
                      </span>
                      <button type="button" className={cn(buttonClasses, "min-h-8 px-2.5")} disabled={recordingNow} onClick={() => play(takeUrl(t.take), t.ends)}>
                        Play
                      </button>
                      {kept ? (
                        <span className="px-2 text-[12px] text-[#D4AF37]">Chosen</span>
                      ) : (
                        <>
                          <button type="button" className={cn(buttonClasses, "min-h-8 px-2.5")} disabled={recordingNow} onClick={() => keep(t.take)}>
                            Keep
                          </button>
                          <button type="button" className={cn(buttonClasses, "min-h-8 px-2.5")} disabled={recordingNow} onClick={() => discard(t.take)}>
                            Discard
                          </button>
                        </>
                      )}
                    </li>
                  );
                })}
                {scenePending.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 text-[13px] text-[#e3a35a]">
                    Not on disk yet (kept in this browser)
                    <button type="button" className={cn(buttonClasses, "min-h-8 px-2.5")} onClick={() => void flushPending()}>
                      Retry save
                    </button>
                  </li>
                ))}
              </ul>
              {mode === "playback" && (
                <button type="button" className={cn(buttonClasses, "mt-2 min-h-8 px-2.5")} onClick={stopPlayback}>
                  Stop playback
                </button>
              )}
            </section>
          </footer>
        </>
      )}

      {panel && step === "room" && (
        <MasterPanel
          api={api}
          piece={script.piece}
          status={status}
          working={working}
          log={finishLog}
          selectedText={scene.sentences[selected]?.text}
          lang={script.lang}
          dir={script.dir}
          canCompare={Boolean(sentenceTimings && scene.sentences[selected] && sentenceTimings[scene.sentences[selected].id])}
          playing={mode === "playback"}
          onAb={abPlay}
          onStop={stopPlayback}
          onImport={importFile}
          onUse={useSourceFile}
          onClose={() => setPanel(false)}
          pagePath={pagePath}
        />
      )}
      {working && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#060506]/70" role="status">
          <p className="text-[15px] text-[#D4AF37]">{working}</p>
        </div>
      )}
    </div>
  );
}

// --- the teleprompter ---

function Teleprompter({
  sentences,
  current,
  lang,
  dir,
  dimRead,
  onSelect,
  sceneKey,
  insetEnd
}: {
  sentences: ScriptSentence[];
  current: number;
  lang: string;
  dir: "rtl" | "ltr";
  dimRead: boolean;
  onSelect?: (index: number) => void;
  sceneKey: number;
  insetEnd: number;
}) {
  const columnRef = useRef<HTMLDivElement>(null);
  // Where the column sits; a new scene jumps into place, within a scene the text glides
  const [position, setPosition] = useState({ y: 0, scene: sceneKey, glide: false });
  // Paragraphs, with their line breaks
  const paragraphs = useMemo(() => {
    const out: { key: number; items: { sentence: ScriptSentence; index: number }[] }[] = [];
    sentences.forEach((sentence, index) => {
      const last = out[out.length - 1];
      if (last && last.key === sentence.paragraph) last.items.push({ sentence, index });
      else out.push({ key: sentence.paragraph, items: [{ sentence, index }] });
    });
    return out;
  }, [sentences]);

  // The current sentence sits in the upper-middle of the screen
  useLayoutEffect(() => {
    const el = columnRef.current?.querySelector<HTMLElement>(`[data-i="${current}"]`);
    if (!el || !columnRef.current) return;
    const top = el.getBoundingClientRect().top - columnRef.current.getBoundingClientRect().top;
    const y = window.innerHeight * 0.36 - top;
    setPosition((previous) => ({ y, scene: sceneKey, glide: previous.scene === sceneKey }));
  }, [current, sentences, sceneKey, insetEnd]);

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      aria-label="Text"
      // The text fades out under the header and the keys
      style={{
        right: insetEnd,
        maskImage: "linear-gradient(to bottom, transparent 0, transparent 90px, black 220px, black 78%, transparent 96%)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0, transparent 90px, black 220px, black 78%, transparent 96%)"
      }}
    >
      <div
        ref={columnRef}
        lang={lang}
        dir={dir}
        className={cn(
          "mx-auto max-w-[900px] px-10",
          position.glide && "transition-transform duration-700 ease-[cubic-bezier(0.25,0.8,0.3,1)] motion-reduce:transition-none"
        )}
        style={{
          transform: `translateY(${position.y}px)`,
          fontFamily: lang === "he" ? "var(--font-frank-ruhl)" : "var(--font-serif)",
          fontSize: 40,
          lineHeight: 1.7,
          fontWeight: lang === "he" ? 300 : 400
        }}
      >
        {paragraphs.map((p) => (
          <p key={p.key} className="mb-[0.7em]">
            {p.items.map(({ sentence, index }) => (
              <span key={sentence.id}>
                <span
                  data-i={index}
                  onClick={onSelect ? () => onSelect(index) : undefined}
                  className={cn(
                    "transition-[color,opacity] duration-500",
                    index === current
                      ? "text-[#EDE6D8] opacity-100"
                      : index < current && dimRead
                        ? "text-[#EDE6D8] opacity-25"
                        : "text-[#EDE6D8] opacity-50",
                    onSelect && "cursor-pointer hover:opacity-80"
                  )}
                >
                  {sentence.text}
                </span>
                {sentence.lineBreakAfter ? <br /> : " "}
              </span>
            ))}
          </p>
        ))}
        <div className="h-[70vh]" />
      </div>
    </div>
  );
}

// --- setup ---

function Setup({
  script,
  status,
  devices,
  deviceId,
  mic,
  micError,
  busy,
  countdown,
  testUrl,
  pagePath,
  onAllow,
  onDevice,
  onTest,
  onRoomTone,
  onEnter,
  notice
}: {
  script: RecordingScript;
  status: RecordingStatus;
  devices: MediaDeviceInfo[];
  deviceId: string;
  mic: Microphone | null;
  micError: string | null;
  busy: null | "test" | "roomtone";
  countdown: number;
  testUrl: string | null;
  pagePath: string;
  onAllow: () => void;
  onDevice: (id: string) => void;
  onTest: () => void;
  onRoomTone: () => void;
  onEnter: () => void;
  notice: { text: string; error?: boolean } | null;
}) {
  const sentences = script.scenes.reduce((n, s) => n + s.sentences.length, 0);
  return (
    <div className="relative h-full overflow-y-auto">
      <div className="mx-auto grid max-w-[1100px] gap-16 px-10 py-14 lg:grid-cols-[1fr_320px]">
        <div>
          <Link href={pagePath} className={cn(labelClasses, "text-[#9C9588] hover:text-[#D4AF37]")}>
            ← Back to the piece
          </Link>
          <p className={cn(labelClasses, "mt-10 text-[#D4AF37]")}>Recording room</p>
          <h1 className="mt-3 text-[56px] leading-[1.1]" lang={script.lang} dir={script.dir} style={{ fontFamily: "var(--font-frank-ruhl)", fontWeight: 300 }}>
            {script.title}
          </h1>
          <p className="mt-3 text-[14px] text-[#9C9588]">
            {script.scenes.length} scene{script.scenes.length === 1 ? "" : "s"} · {sentences} sentences
          </p>

          <section className="mt-12 border-t border-[#EDE6D8]/10 pt-8">
            <h2 className={cn(labelClasses, "font-sans", "text-[#EDE6D8]/80")}>1 · Microphone</h2>
            {!devices.length ? (
              <div className="mt-5">
                <button type="button" className={goldButtonClasses} onClick={onAllow}>
                  Allow the microphone
                </button>
                <p className="mt-3 text-[13px] text-[#9C9588]">Chrome asks once. Echo cancellation, noise suppression and auto gain stay off.</p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <label className="block">
                  <span className="text-[13px] text-[#9C9588]">Input</span>
                  <select
                    value={deviceId}
                    onChange={(event) => onDevice(event.target.value)}
                    className="mt-2 block w-full border border-[#EDE6D8]/20 bg-[#0d0b0c] px-3 py-2.5 text-[15px] text-[#EDE6D8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                  >
                    {devices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || d.deviceId}
                      </option>
                    ))}
                  </select>
                </label>
                {mic && (
                  <>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[13px]">
                      <dt className="text-[#9C9588]">Device</dt>
                      <dd>{mic.info.label}</dd>
                      <dt className="text-[#9C9588]">Sample rate</dt>
                      <dd className="tabular-nums">
                        {mic.info.trackSampleRate ? `${mic.info.trackSampleRate} Hz from the device, ` : ""}
                        recording at {mic.context.sampleRate} Hz, 24-bit
                      </dd>
                      <dt className="text-[#9C9588]">Channels</dt>
                      <dd>{mic.info.channels ?? "?"} from the device, recorded as mono</dd>
                      <dt className="text-[#9C9588]">Processing</dt>
                      <dd className={mic.info.processingOff ? "" : "text-[#e3a35a]"}>
                        {mic.info.processingOff ? "off (raw signal)" : "the browser kept some processing on"}
                      </dd>
                    </dl>
                    <LevelMeter analyser={mic.analyser} />
                  </>
                )}
              </div>
            )}
            {micError && <p className="mt-4 text-[13px] text-[#ff8a7f]">{micError}</p>}
          </section>

          <section className="mt-10 border-t border-[#EDE6D8]/10 pt-8">
            <h2 className={cn(labelClasses, "font-sans", "text-[#EDE6D8]/80")}>2 · Test and room tone</h2>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" className={buttonClasses} disabled={!mic || Boolean(busy)} onClick={onTest}>
                {busy === "test" ? `Recording… ${countdown}` : `Test (${TEST_SECONDS} s)`}
              </button>
              <button type="button" className={buttonClasses} disabled={!mic || Boolean(busy)} onClick={onRoomTone}>
                {busy === "roomtone" ? `Stay silent… ${countdown}` : status.roomTone ? "Room tone ✓ (record again)" : `Room tone (${ROOM_TONE_SECONDS} s of silence)`}
              </button>
            </div>
            {testUrl && (
              <audio key={testUrl} src={testUrl} controls autoPlay className="mt-4 w-full max-w-md" />
            )}
            {notice && <p className={cn("mt-3 text-[13px]", notice.error ? "text-[#ff8a7f]" : "text-[#D4AF37]/90")}>{notice.text}</p>}
          </section>

          <div className="mt-12">
            <button type="button" className={goldButtonClasses} disabled={!mic} onClick={onEnter}>
              Enter the room →
            </button>
          </div>
        </div>

        <aside className="lg:pt-24">
          <h2 className={cn(labelClasses, "font-sans", "text-[#D4AF37]")}>Before you start</h2>
          <ul className="mt-4 space-y-3 text-[14px] leading-[1.6] text-[#EDE6D8]/80">
            <li>Stay about a hand&apos;s width from the microphone, and keep it there.</li>
            <li>Use a pop filter.</li>
            <li>Keep the room quiet: fridge, fan and phone off.</li>
            <li>Drink water. Keep the glass close.</li>
            <li>Read one scene at a time, and rest between them.</li>
            <li>Press Space when you finish each sentence. If you press too early, ↑ undoes it.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}

// --- after Finish: export, import a cleaned file, compare, switch ---

function MasterPanel({
  api,
  piece,
  status,
  working,
  log,
  selectedText,
  lang,
  dir,
  canCompare,
  playing,
  onAb,
  onStop,
  onImport,
  onUse,
  onClose,
  pagePath
}: {
  api: string;
  piece: string;
  status: RecordingStatus;
  working: string | null;
  log: string | null;
  selectedText?: string;
  lang: string;
  dir: "rtl" | "ltr";
  canCompare: boolean;
  playing: boolean;
  onAb: (source: "master" | "enhanced") => void;
  onStop: () => void;
  onImport: (file: File) => void;
  onUse: (source: "master" | "enhanced") => void;
  onClose: () => void;
  pagePath: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="absolute inset-y-0 end-0 z-30 w-[480px] overflow-y-auto border-s border-[#EDE6D8]/10 bg-[#0a0809]/95 px-8 py-8 backdrop-blur">
      <div className="flex items-center justify-between">
        <p className={cn(labelClasses, "text-[#D4AF37]")}>Master</p>
        <button type="button" className={cn(buttonClasses, "min-h-8 px-2.5")} onClick={onClose}>
          Close
        </button>
      </div>
      {status.master ? (
        <>
          <p className="mt-4 text-[14px] text-[#EDE6D8]/85">
            {formatTime(status.master.duration)} · 48 kHz, 24-bit, mono ·{" "}
            {status.narration ? (
              <>
                the site plays the <span className="text-[#D4AF37]">{status.active === "enhanced" ? "cleaned file" : "original master"}</span>
              </>
            ) : (
              "narration.m4a not made yet"
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className={buttonClasses} href={`${api}?file=master&download=1`} download={`${piece}-master.wav`}>
              Export master
            </a>
            <Link className={buttonClasses} href={pagePath} target="_blank">
              Open the reading page ↗
            </Link>
          </div>

          <section className="mt-8 border-t border-[#EDE6D8]/10 pt-6">
            <h3 className={cn(labelClasses, "font-sans", "text-[#EDE6D8]/80")}>Import a cleaned file</h3>
            <p className="mt-2 text-[13px] leading-[1.6] text-[#9C9588]">
              WAV, MP3 or M4A, cleaned from the exported master. Its length must match the master within 0.2 s. The takes
              and the master are never changed.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".wav,.mp3,.m4a,audio/wav,audio/mpeg,audio/mp4"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImport(file);
                event.target.value = "";
              }}
            />
            <button type="button" className={cn(buttonClasses, "mt-3")} disabled={Boolean(working)} onClick={() => fileRef.current?.click()}>
              Choose file…
            </button>
            {status.enhanced && (
              <p className="mt-3 text-[13px] text-[#EDE6D8]/80">
                recording/{status.enhanced.file} · {status.enhanced.duration ? `${status.enhanced.duration.toFixed(2)} s` : ""}
              </p>
            )}
          </section>

          {status.enhanced && (
            <section className="mt-8 border-t border-[#EDE6D8]/10 pt-6">
              <h3 className={cn(labelClasses, "font-sans", "text-[#EDE6D8]/80")}>Compare on one sentence</h3>
              <p className="mt-2 text-[13px] text-[#9C9588]">Click a sentence in the text to choose it.</p>
              {selectedText && (
                <p className="mt-3 text-[18px] leading-[1.6]" lang={lang} dir={dir} style={{ fontFamily: "var(--font-frank-ruhl)" }}>
                  {selectedText}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={buttonClasses} disabled={!canCompare} onClick={() => onAb("master")}>
                  A · original
                </button>
                <button type="button" className={buttonClasses} disabled={!canCompare} onClick={() => onAb("enhanced")}>
                  B · cleaned
                </button>
                {playing && (
                  <button type="button" className={buttonClasses} onClick={onStop}>
                    Stop
                  </button>
                )}
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={status.active === "enhanced" ? goldButtonClasses : buttonClasses}
                  disabled={Boolean(working) || status.active === "enhanced"}
                  onClick={() => onUse("enhanced")}
                >
                  {status.active === "enhanced" ? "Site plays the cleaned file" : "Use the cleaned file"}
                </button>
                <button
                  type="button"
                  className={status.active !== "enhanced" ? goldButtonClasses : buttonClasses}
                  disabled={Boolean(working) || status.active !== "enhanced"}
                  onClick={() => onUse("master")}
                >
                  {status.active !== "enhanced" ? "Site plays the original" : "Back to the original"}
                </button>
              </div>
            </section>
          )}
          {log && (
            <details className="mt-8 border-t border-[#EDE6D8]/10 pt-6 text-[12px] text-[#9C9588]">
              <summary className="cursor-pointer">Stories build output</summary>
              <pre className="mt-3 whitespace-pre-wrap font-mono" dir="ltr">
                {log}
              </pre>
            </details>
          )}
          {!status.encoder && (
            <p className="mt-6 text-[13px] text-[#e3a35a]">
              No audio encoder found. Install ffmpeg (<code>brew install ffmpeg</code>) and press Finish again.
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-[14px] text-[#9C9588]">Finish the recording to make the master.</p>
      )}
    </div>
  );
}
