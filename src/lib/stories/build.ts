/**
 * Builds a story's generated files from its sources. Used by
 * scripts/stories/build.ts and by the dev-only scene editor route.
 * Relative imports carry their .ts extension so Node can run this directly.
 */
import fs from "node:fs";
import path from "node:path";
import { assertNarrationMatches, type NarrationManifest } from "../library/narration-check.ts";
import { estimateTimings, parseStory, reconstructStory } from "./parse.ts";
import { resolveScenes } from "./scenes.ts";
import type { ResolvedScene, Scene, Sentence, Timings } from "./types";

// Folder stories (story.he.md + meta.json + scenes.json) are pieces of the
// library's "stories" collection
export const STORIES_DIR = path.join(process.cwd(), "content", "library", "stories");

export function storyDir(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Invalid story slug "${slug}"`);
  return path.join(STORIES_DIR, slug);
}

export function listStorySlugs(): string[] {
  if (!fs.existsSync(STORIES_DIR)) return [];
  return fs
    .readdirSync(STORIES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(STORIES_DIR, entry.name, "meta.json")))
    .map((entry) => entry.name)
    .sort();
}

export function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

export type BuildResult = {
  slug: string;
  sentences: Sentence[];
  timings: Timings;
  timingsWritten: boolean;
  scenes: ResolvedScene[];
  roundTripOk: boolean;
};

/**
 * 1. story.he.md -> generated/sentences.json
 * 2. generated/timings.json, estimated when missing, when asked to
 *    (fakeTimings), or when the existing file is itself an estimate
 * 3. scenes.json anchors resolved (throws on an unmatched snippet)
 */
export function buildStory(slug: string, { fakeTimings = false } = {}): BuildResult {
  const dir = storyDir(slug);
  const source = fs.readFileSync(path.join(dir, "story.he.md"), "utf8");
  const sentences = parseStory(source);
  writeJson(path.join(dir, "generated", "sentences.json"), sentences);

  const timingsFile = path.join(dir, "generated", "timings.json");
  const existing = fs.existsSync(timingsFile) ? readJson<Timings>(timingsFile) : null;
  let timings: Timings;
  let timingsWritten = false;
  if (!existing || fakeTimings || existing._estimated) {
    timings = estimateTimings(sentences);
    writeJson(timingsFile, timings);
    timingsWritten = true;
  } else {
    timings = existing;
    // Recorded in the recording room: say exactly which sentences changed
    const manifestFile = path.join(dir, "generated", "narration.json");
    assertNarrationMatches(
      fs.existsSync(manifestFile) ? readJson<NarrationManifest>(manifestFile) : null,
      sentences,
      slug
    );
    const missing = sentences.filter((s) => !Array.isArray(timings[s.id])).map((s) => s.id);
    if (missing.length) {
      throw new Error(
        `${slug}/generated/timings.json has no timing for ${missing.join(", ")}.\n` +
          "Re-run the alignment for the current text, or pass --fake-timings to replace it with estimates."
      );
    }
  }

  const scenes = resolveScenes(readJson<Scene[]>(path.join(dir, "scenes.json")), sentences);
  const roundTripOk = reconstructStory(sentences) === source.replace(/\r\n?/g, "\n");
  return { slug, sentences, timings, timingsWritten, scenes, roundTripOk };
}
