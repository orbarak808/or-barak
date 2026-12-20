import fs from "node:fs";
import path from "node:path";
import { listStorySlugs, readJson, storyDir } from "./build";
import { wordCount } from "./parse";
import { resolveScenes } from "./scenes";
import type { Scene, Sentence, StoryData, StoryMeta, Timings } from "./types";

// Hebrew prose read silently, words per minute
const READING_WPM = 200;

export { listStorySlugs };

/**
 * Reads content/library/stories/<slug>/ (meta, scenes and the files built by
 * `npm run stories:build`). Returns null when the story doesn't exist.
 */
export function loadStory(slug: string): StoryData | null {
  if (!listStorySlugs().includes(slug)) return null;
  const dir = storyDir(slug);
  const generated = path.join(dir, "generated");
  if (!fs.existsSync(path.join(generated, "sentences.json"))) {
    throw new Error(`content/library/stories/${slug} has not been built. Run: npm run stories:build`);
  }

  const meta = readJson<StoryMeta>(path.join(dir, "meta.json"));
  const sentences = readJson<Sentence[]>(path.join(generated, "sentences.json"));
  const rawTimings = readJson<Timings>(path.join(generated, "timings.json"));
  const timings = sentences.map((s) => {
    const timing = rawTimings[s.id];
    if (!Array.isArray(timing)) {
      throw new Error(`${slug}: no timing for ${s.id}. Run: npm run stories:build`);
    }
    return timing;
  });
  const scenes = resolveScenes(readJson<Scene[]>(path.join(dir, "scenes.json")), sentences);

  const words = sentences.reduce((n, s) => n + wordCount(s.text), 0);
  return {
    slug,
    meta: {
      ...meta,
      readMinutes: meta.readMinutes ?? Math.ceil(words / READING_WPM),
      listenMinutes: meta.listenMinutes ?? Math.ceil(timings[timings.length - 1][1] / 60)
    },
    sentences,
    timings,
    timingsEstimated: Boolean(rawTimings._estimated),
    scenes
  };
}
