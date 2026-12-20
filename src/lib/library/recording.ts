/**
 * The recording room's server side (development only: imported by the
 * room's page.dev.tsx and route.dev.ts, which production builds never see).
 *
 * Masters live beside the content, never in public/:
 *   content/library/<collection>/<piece>/recording/
 *     takes/scene-NN-take-K.wav + .json   every take, as recorded
 *     scene-NN.wav + .json                the take chosen for each scene
 *     roomtone.wav                        10 s of the room, for cleanup
 *     master.wav                          the chosen takes, joined
 *     enhanced.<ext>                      a cleaned master, imported
 *     state.json                          which of the two the site plays
 * The web file is public/library/<collection>/<piece>/narration.m4a.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { loadStory } from "@/lib/stories/loader";
import { storyDir } from "@/lib/stories/build";
import { STORIES_COLLECTION } from "@/lib/stories/routes";
import type { Sentence, Timings } from "@/lib/stories/types";
import { parseBody } from "./body";
import { LIBRARY_DIR, PUBLIC_DIR, listPieceFiles, narrationFile, readMarkdownPiece, timingsFile } from "./content";
import type { NarrationManifest } from "./narration-check";
import { compareNarration, describeNarrationIssues } from "./narration-check";
import { RECORDING_BITS, RECORDING_SAMPLE_RATE, parseWav, wavHeader } from "./wav";

const run = promisify(execFile);

/** Silence between scenes in the joined master */
export const SCENE_GAP_SECONDS = 1.2;
/** Takes kept per scene */
export const MAX_TAKES = 3;
/** How far an imported, cleaned file may differ from the master in length */
export const LENGTH_TOLERANCE = 0.2;
export const ENHANCED_TYPES = ["wav", "mp3", "m4a"] as const;

export type ScriptSentence = Pick<Sentence, "id" | "text" | "paragraph" | "lineBreakAfter" | "style">;
export type ScriptScene = { title: string; tone?: string; sentences: ScriptSentence[] };

/** What the room shows: the piece's sentences, grouped by scene */
export type RecordingScript = {
  collection: string;
  piece: string;
  format: "markdown" | "story";
  title: string;
  lang: "he" | "en";
  dir: "rtl" | "ltr";
  scenes: ScriptScene[];
};

/** A take's marks: the frame (at 48 kHz) where each sentence ends */
export type TakeMarks = {
  scene: number;
  take: number;
  sampleRate: number;
  frames: number;
  recordedAt: string;
  device?: string;
  marks: { id: string; text: string; frame: number }[];
};

export type TakeStatus = {
  take: number;
  duration: number;
  marked: number;
  total: number;
  recordedAt: string;
  /** Where each marked sentence ends, in seconds into the take */
  ends: number[];
};

export type RecordingStatus = {
  scenes: { takes: TakeStatus[]; kept: number | null }[];
  roomTone: boolean;
  master: { duration: number } | null;
  enhanced: { file: string; duration: number } | null;
  /** Which file narration.m4a was made from */
  active: "master" | "enhanced" | null;
  narration: boolean;
  /** The recorded timings on the master's timeline, once finished */
  timings: Record<string, [number, number]> | null;
  encoder: "ffmpeg" | "afconvert" | null;
};

// --- the piece ---

export function getRecordingScript(collection: string, piece: string): RecordingScript | null {
  const file = listPieceFiles(collection).find((p) => p.slug === piece);
  if (!file) return null;

  if (file.format === "story") {
    if (collection !== STORIES_COLLECTION) return null;
    const story = loadStory(piece);
    if (!story) return null;
    // Folder stories have no scene headings: one scene
    return {
      collection,
      piece,
      format: "story",
      title: story.meta.title,
      lang: story.meta.lang === "en" ? "en" : "he",
      dir: story.meta.dir,
      scenes: [{ title: story.meta.title, sentences: story.sentences.map(scriptSentence) }]
    };
  }

  const { frontmatter, body } = readMarkdownPiece(file);
  const scenes: ScriptScene[] = [];
  for (const block of parseBody(body, { paragraphs: frontmatter.paragraphs })) {
    if (block.type === "scene") scenes.push({ title: block.title, tone: block.tone, sentences: [] });
    if (block.type !== "text") continue;
    // Text before the first heading is a scene of its own
    if (!scenes.length) scenes.push({ title: frontmatter.title, sentences: [] });
    scenes[scenes.length - 1].sentences.push(...block.sentences.map(scriptSentence));
  }
  return {
    collection,
    piece,
    format: "markdown",
    title: frontmatter.title,
    lang: frontmatter.lang,
    dir: frontmatter.lang === "he" ? "rtl" : "ltr",
    scenes: scenes.filter((scene) => scene.sentences.length)
  };
}

function scriptSentence({ id, text, paragraph, lineBreakAfter, style }: Sentence): ScriptSentence {
  return { id, text, paragraph, lineBreakAfter, style };
}

// --- files ---

const pad = (n: number) => String(n).padStart(2, "0");

export function recordingDir(collection: string, piece: string) {
  return path.join(LIBRARY_DIR, collection, piece, "recording");
}
const takesDir = (dir: string) => path.join(dir, "takes");
const takeBase = (dir: string, scene: number, take: number) => path.join(takesDir(dir), `scene-${pad(scene)}-take-${take}`);
const keptBase = (dir: string, scene: number) => path.join(dir, `scene-${pad(scene)}`);
export const narrationPublicPath = (collection: string, piece: string) => `/library/${collection}/${piece}/narration.m4a`;
const narrationOut = (collection: string, piece: string) => path.join(PUBLIC_DIR, narrationPublicPath(collection, piece));

function readJson<T>(file: string): T | null {
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as T) : null;
}
function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

/** Duration of a WAV from its header, without reading the whole file */
function wavDuration(file: string) {
  if (!fs.existsSync(file)) return null;
  const fd = fs.openSync(file, "r");
  try {
    const head = Buffer.alloc(4096);
    const read = fs.readSync(fd, head, 0, head.length, 0);
    const info = parseWav(new Uint8Array(head.buffer, head.byteOffset, read));
    const blockAlign = info.channels * (info.bitsPerSample / 8);
    const dataStart = info.data.byteOffset - head.byteOffset;
    return (fs.statSync(file).size - dataStart) / blockAlign / info.sampleRate;
  } finally {
    fs.closeSync(fd);
  }
}

function listTakes(dir: string, scene: number): number[] {
  const folder = takesDir(dir);
  if (!fs.existsSync(folder)) return [];
  const pattern = new RegExp(`^scene-${pad(scene)}-take-(\\d+)\\.json$`);
  return fs
    .readdirSync(folder)
    .map((name) => pattern.exec(name)?.[1])
    .filter((n): n is string => Boolean(n))
    .map(Number)
    .filter((n) => fs.existsSync(`${takeBase(dir, scene, n)}.wav`))
    .sort((a, b) => a - b);
}

function enhancedFile(dir: string) {
  for (const ext of ENHANCED_TYPES) {
    const file = path.join(dir, `enhanced.${ext}`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

type State = { active?: "master" | "enhanced"; enhancedDuration?: number };

export async function getStatus(script: RecordingScript): Promise<RecordingStatus> {
  const dir = recordingDir(script.collection, script.piece);
  const state = readJson<State>(path.join(dir, "state.json")) ?? {};
  const enhanced = enhancedFile(dir);
  const masterDuration = wavDuration(path.join(dir, "master.wav"));
  return {
    scenes: script.scenes.map((scene, i) => {
      const number = i + 1;
      const takes = listTakes(dir, number).map((take): TakeStatus => {
        const marks = readJson<TakeMarks>(`${takeBase(dir, number, take)}.json`)!;
        return {
          take,
          duration: marks.frames / marks.sampleRate,
          marked: marks.marks.length,
          total: scene.sentences.length,
          recordedAt: marks.recordedAt,
          ends: marks.marks.map((m) => round(m.frame / marks.sampleRate))
        };
      });
      const kept = readJson<TakeMarks>(`${keptBase(dir, number)}.json`)?.take ?? null;
      return { takes, kept };
    }),
    roomTone: fs.existsSync(path.join(dir, "roomtone.wav")),
    master: masterDuration === null ? null : { duration: masterDuration },
    enhanced: enhanced ? { file: path.basename(enhanced), duration: state.enhancedDuration ?? 0 } : null,
    active: state.active ?? null,
    narration: fs.existsSync(narrationOut(script.collection, script.piece)),
    timings: masterDuration === null ? null : recordedTimings(script),
    encoder: (await findEncoder())?.name ?? null
  };
}

function outputs(script: RecordingScript) {
  return script.format === "story"
    ? {
        timings: path.join(storyDir(script.piece), "generated", "timings.json"),
        manifest: path.join(storyDir(script.piece), "generated", "narration.json")
      }
    : { timings: timingsFile(script.collection, script.piece), manifest: narrationFile(script.collection, script.piece) };
}

function recordedTimings(script: RecordingScript) {
  const { timings, manifest } = outputs(script);
  if (!fs.existsSync(manifest)) return null;
  const data = readJson<Timings>(timings);
  if (!data || data._estimated) return null;
  return Object.fromEntries(Object.entries(data).filter((e): e is [string, [number, number]] => Array.isArray(e[1])));
}

/** The file behind a GET, for playback and export */
export function audioFile(
  script: RecordingScript,
  which: string,
  scene?: number,
  take?: number
): { file: string; type: string } | null {
  const dir = recordingDir(script.collection, script.piece);
  const wav = (file: string) => (fs.existsSync(file) ? { file, type: "audio/wav" } : null);
  if (which === "take" && scene && take) return wav(`${takeBase(dir, scene, take)}.wav`);
  if (which === "master") return wav(path.join(dir, "master.wav"));
  if (which === "roomtone") return wav(path.join(dir, "roomtone.wav"));
  if (which === "enhanced") {
    const file = enhancedFile(dir);
    if (!file) return null;
    const ext = path.extname(file).slice(1);
    return { file, type: ext === "mp3" ? "audio/mpeg" : ext === "m4a" ? "audio/mp4" : "audio/wav" };
  }
  return null;
}

function checkWav(bytes: Uint8Array) {
  const info = parseWav(bytes);
  if (info.sampleRate !== RECORDING_SAMPLE_RATE || info.channels !== 1 || info.bitsPerSample !== RECORDING_BITS) {
    throw new Error(
      `Expected ${RECORDING_SAMPLE_RATE / 1000} kHz, ${RECORDING_BITS}-bit mono; got ${info.sampleRate} Hz, ${info.bitsPerSample}-bit, ${info.channels} channels`
    );
  }
  return info;
}

/** Saves a new take of a scene. Returns its number. */
export function saveTake(script: RecordingScript, scene: number, wav: Uint8Array, marks: Omit<TakeMarks, "take" | "scene">) {
  if (!script.scenes[scene - 1]) throw new Error(`No scene ${scene}`);
  const info = checkWav(wav);
  const dir = recordingDir(script.collection, script.piece);
  const existing = listTakes(dir, scene);
  if (existing.length >= MAX_TAKES) {
    throw new Error(`Scene ${scene} already has ${MAX_TAKES} takes. Discard one first.`);
  }
  // Numbers are never reused, so a discarded take's files are never overwritten
  const discarded = fs.existsSync(path.join(takesDir(dir), "discarded"))
    ? fs.readdirSync(path.join(takesDir(dir), "discarded"))
    : [];
  const used = [...existing, ...discarded.map((name) => Number(/-take-(\d+)\./.exec(name)?.[1] ?? 0))];
  const take = Math.max(0, ...used) + 1;
  const base = takeBase(dir, scene, take);
  fs.mkdirSync(path.dirname(base), { recursive: true });
  fs.writeFileSync(`${base}.wav`, wav);
  writeJson(`${base}.json`, { scene, take, ...marks, frames: info.frames } satisfies TakeMarks);
  return take;
}

/** Makes a take the scene's chosen one (scene-NN.wav). The take itself stays. */
export function keepTake(script: RecordingScript, scene: number, take: number) {
  const dir = recordingDir(script.collection, script.piece);
  const base = takeBase(dir, scene, take);
  if (!fs.existsSync(`${base}.wav`)) throw new Error(`Scene ${scene} has no take ${take}`);
  fs.copyFileSync(`${base}.wav`, `${keptBase(dir, scene)}.wav`);
  fs.copyFileSync(`${base}.json`, `${keptBase(dir, scene)}.json`);
}

/** Moves a take aside (takes/discarded/), freeing its slot. Nothing is deleted. */
export function discardTake(script: RecordingScript, scene: number, take: number) {
  const dir = recordingDir(script.collection, script.piece);
  const base = takeBase(dir, scene, take);
  const kept = readJson<TakeMarks>(`${keptBase(dir, scene)}.json`);
  if (kept?.take === take) throw new Error("This is the scene's chosen take. Choose another one first.");
  const aside = path.join(takesDir(dir), "discarded");
  fs.mkdirSync(aside, { recursive: true });
  for (const ext of ["wav", "json"]) {
    if (fs.existsSync(`${base}.${ext}`)) fs.renameSync(`${base}.${ext}`, path.join(aside, `${path.basename(base)}.${ext}`));
  }
}

export function saveRoomTone(script: RecordingScript, wav: Uint8Array) {
  checkWav(wav);
  const dir = recordingDir(script.collection, script.piece);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "roomtone.wav"), wav);
}

// --- encoding ---

type Encoder = { name: "ffmpeg" | "afconvert"; bin: string };

async function findEncoder(): Promise<Encoder | null> {
  const dirs = [...(process.env.PATH ?? "").split(path.delimiter), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];
  const executable = (file: string) => {
    try {
      fs.accessSync(file, fs.constants.X_OK);
      return true;
    } catch {
      return false;
    }
  };
  const find = (name: string) => dirs.map((dir) => path.join(dir, name)).find(executable);
  const ffmpeg = find("ffmpeg");
  if (ffmpeg) return { name: "ffmpeg", bin: ffmpeg };
  // macOS's own converter makes the same AAC file
  const afconvert = process.platform === "darwin" ? find("afconvert") : undefined;
  return afconvert ? { name: "afconvert", bin: afconvert } : null;
}

export const INSTALL_FFMPEG = "brew install ffmpeg";

/** Any audio file -> the web file (AAC, ~128 kbps, mono) */
async function encodeNarration(source: string, out: string) {
  const encoder = await findEncoder();
  if (!encoder) {
    throw new Error(`No encoder found, so narration.m4a wasn't made (the WAV master is saved). Install ffmpeg: ${INSTALL_FFMPEG}`);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const temp = `${out}.part.m4a`;
  const args =
    encoder.name === "ffmpeg"
      ? ["-y", "-hide_banner", "-loglevel", "error", "-i", source, "-ac", "1", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", temp]
      : ["-f", "m4af", "-d", "aac", "-b", "128000", "-s", "0", "-c", "1", source, temp];
  await run(encoder.bin, args, { maxBuffer: 16 * 1024 * 1024 });
  fs.renameSync(temp, out);
  return encoder.name;
}

/** Length of any audio file, by decoding it to a temporary WAV */
async function audioDuration(file: string) {
  if (file.endsWith(".wav")) return wavDuration(file)!;
  const encoder = await findEncoder();
  if (!encoder) throw new Error(`Can't read ${path.extname(file)} files without ffmpeg. Install it: ${INSTALL_FFMPEG}`);
  const temp = path.join(os.tmpdir(), `recording-room-${process.pid}-${Date.now()}.wav`);
  try {
    const args =
      encoder.name === "ffmpeg"
        ? ["-y", "-hide_banner", "-loglevel", "error", "-i", file, "-c:a", "pcm_s16le", temp]
        : ["-f", "WAVE", "-d", "LEI16", file, temp];
    await run(encoder.bin, args);
    return wavDuration(temp)!;
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

// --- finishing ---

function mismatchError(scene: number, title: string, recorded: TakeMarks["marks"], current: ScriptSentence[]) {
  const issues = compareNarration(recorded, current);
  return new Error(
    [
      `Scene ${scene} (${title}): the text changed since this take was recorded. Re-record the scene.`,
      ...describeNarrationIssues(issues).map((line) => `  · ${line}`)
    ].join("\n")
  );
}

/** Points the piece at narration.m4a and rebuilds it */
async function linkNarration(script: RecordingScript) {
  const audio = narrationPublicPath(script.collection, script.piece);
  if (script.format === "story") {
    const metaFile = path.join(storyDir(script.piece), "meta.json");
    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8")) as Record<string, unknown>;
    if (meta.audio !== audio) writeJson(metaFile, { ...meta, audio });
  } else {
    const file = listPieceFiles(script.collection).find((p) => p.slug === script.piece);
    if (file?.format !== "markdown") throw new Error("Piece file not found");
    const source = fs.readFileSync(file.file, "utf8");
    const match = /^---\n([\s\S]*?)\n---/.exec(source.replace(/\r\n?/g, "\n"));
    if (!match) throw new Error("The piece has no frontmatter");
    const lines = match[1].split("\n");
    const at = lines.findIndex((line) => /^audio:/.test(line));
    if (at >= 0) lines[at] = "audio: narration.m4a";
    else {
      const published = lines.findIndex((line) => /^published:/.test(line));
      lines.splice(published >= 0 ? published : lines.length, 0, "audio: narration.m4a");
    }
    const updated = source.replace(/\r\n?/g, "\n").replace(match[0], `---\n${lines.join("\n")}\n---`);
    if (updated !== source) fs.writeFileSync(file.file, updated);
  }
  // The stories build checks the piece and keeps the recorded timings
  const { stdout, stderr } = await run(
    process.execPath,
    ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", path.join(process.cwd(), "scripts", "stories", "build.ts"), script.piece],
    { cwd: process.cwd() }
  ).catch((error: { stdout?: string; stderr?: string }) => {
    throw new Error(`The stories build failed:\n${error.stderr || error.stdout || String(error)}`);
  });
  return `${stdout}${stderr}`.trim();
}

export type FinishResult = { master: number; encoder: string | null; warning?: string; build?: string };

/**
 * Joins the chosen takes (scene order, 1.2 s apart) into master.wav, writes
 * the timings from the marks, encodes narration.m4a and links it.
 */
export async function finishRecording(script: RecordingScript): Promise<FinishResult> {
  const dir = recordingDir(script.collection, script.piece);
  const parts: { wav: Uint8Array; marks: TakeMarks }[] = [];
  script.scenes.forEach((scene, i) => {
    const number = i + 1;
    const marks = readJson<TakeMarks>(`${keptBase(dir, number)}.json`);
    const file = `${keptBase(dir, number)}.wav`;
    if (!marks || !fs.existsSync(file)) throw new Error(`Scene ${number} (${scene.title}) has no chosen take yet.`);
    const sameText =
      marks.marks.length === scene.sentences.length &&
      marks.marks.every((m, k) => m.id === scene.sentences[k].id && m.text === scene.sentences[k].text);
    if (!sameText) {
      if (marks.marks.length < scene.sentences.length && marks.marks.every((m, k) => m.text === scene.sentences[k]?.text)) {
        throw new Error(
          `Scene ${number} (${scene.title}): the chosen take marks ${marks.marks.length} of ${scene.sentences.length} sentences. Record it to the end.`
        );
      }
      throw mismatchError(number, scene.title, marks.marks, scene.sentences);
    }
    const buffer = fs.readFileSync(file);
    parts.push({ wav: new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength), marks });
  });

  // Join, and place every sentence on the master's timeline
  const rate = RECORDING_SAMPLE_RATE;
  const gapBytes = Math.round(SCENE_GAP_SECONDS * rate) * 3;
  const timings: Timings = {};
  const recorded: NarrationManifest["sentences"] = [];
  const chunks: Uint8Array[] = [];
  let offsetFrames = 0;
  let dataBytes = 0;
  parts.forEach(({ wav, marks }, i) => {
    const info = checkWav(wav);
    if (i > 0) {
      chunks.push(new Uint8Array(gapBytes));
      dataBytes += gapBytes;
      offsetFrames += gapBytes / 3;
    }
    let previous = 0;
    for (const mark of marks.marks) {
      const end = Math.min(mark.frame, info.frames);
      timings[mark.id] = [round((offsetFrames + previous) / rate), round((offsetFrames + end) / rate)];
      recorded.push({ id: mark.id, text: mark.text });
      previous = end;
    }
    chunks.push(info.data);
    dataBytes += info.data.byteLength;
    offsetFrames += info.frames;
  });

  const masterFile = path.join(dir, "master.wav");
  const fd = fs.openSync(`${masterFile}.part`, "w");
  try {
    fs.writeSync(fd, wavHeader(dataBytes));
    for (const chunk of chunks) fs.writeSync(fd, chunk);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(`${masterFile}.part`, masterFile);

  const { timings: timingsOut, manifest: manifestOut } = outputs(script);
  writeJson(timingsOut, timings);
  writeJson(manifestOut, { recordedAt: new Date().toISOString(), sentences: recorded } satisfies NarrationManifest);

  // A fresh master replaces any earlier cleanup as the source (the cleaned
  // file stays on disk until a new one is imported)
  writeJson(path.join(dir, "state.json"), { ...readJson<State>(path.join(dir, "state.json")), active: "master" });
  let encoder: string | null = null;
  let warning: string | undefined;
  try {
    encoder = await encodeNarration(masterFile, narrationOut(script.collection, script.piece));
  } catch (error) {
    warning = error instanceof Error ? error.message : String(error);
  }
  const build = encoder ? await linkNarration(script) : undefined;
  return { master: offsetFrames / rate, encoder, warning, build };
}

const round = (seconds: number) => Math.round(seconds * 1000) / 1000;

// --- cleanup round trip ---

/**
 * Saves a cleaned version of the master as recording/enhanced.<ext>, after
 * checking its length. An earlier enhanced file is moved to
 * recording/enhanced-old/, never deleted. The site keeps playing the
 * current source until selectSource("enhanced").
 */
export async function importEnhanced(script: RecordingScript, bytes: Uint8Array, ext: string) {
  if (!(ENHANCED_TYPES as readonly string[]).includes(ext)) throw new Error("Choose a WAV, MP3 or M4A file.");
  const dir = recordingDir(script.collection, script.piece);
  const master = wavDuration(path.join(dir, "master.wav"));
  if (master === null) throw new Error("There's no master yet. Finish the recording first.");

  const incoming = path.join(dir, `incoming.${ext}`);
  fs.writeFileSync(incoming, bytes);
  let duration: number;
  try {
    duration = await audioDuration(incoming);
  } catch (error) {
    fs.rmSync(incoming, { force: true });
    throw error;
  }
  if (Math.abs(duration - master) > LENGTH_TOLERANCE) {
    fs.rmSync(incoming, { force: true });
    throw new Error(
      `The lengths don't match: the master is ${master.toFixed(2)} s, this file is ${duration.toFixed(2)} s. ` +
        `They must be within ${LENGTH_TOLERANCE} s, or the sentence timings won't fit. Nothing was changed.`
    );
  }
  const previous = enhancedFile(dir);
  if (previous) {
    const old = path.join(dir, "enhanced-old");
    fs.mkdirSync(old, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.renameSync(previous, path.join(old, `${stamp}${path.extname(previous)}`));
  }
  fs.renameSync(incoming, path.join(dir, `enhanced.${ext}`));
  const state = readJson<State>(path.join(dir, "state.json")) ?? {};
  // The site still plays the master until the cleaned file is confirmed
  writeJson(path.join(dir, "state.json"), {
    ...state,
    active: state.active === "enhanced" ? "master" : state.active,
    enhancedDuration: duration
  });
  if (state.active === "enhanced") await encodeNarration(path.join(dir, "master.wav"), narrationOut(script.collection, script.piece));
  return { master, duration };
}

/** Re-encodes narration.m4a from the master or the cleaned file. Timings stay. */
export async function selectSource(script: RecordingScript, source: "master" | "enhanced") {
  const dir = recordingDir(script.collection, script.piece);
  const file = source === "master" ? path.join(dir, "master.wav") : enhancedFile(dir);
  if (!file || !fs.existsSync(file)) throw new Error(source === "master" ? "There's no master yet." : "Import a cleaned file first.");
  const encoder = await encodeNarration(file, narrationOut(script.collection, script.piece));
  writeJson(path.join(dir, "state.json"), { ...readJson<State>(path.join(dir, "state.json")), active: source });
  await linkNarration(script);
  return { encoder };
}
