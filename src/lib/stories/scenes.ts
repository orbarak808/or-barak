/**
 * Scene anchors. Scenes point at text ("the sentence that begins with ..."),
 * not at seconds or ids, so re-recording or editing the story doesn't break
 * the cue sheet. Pure functions, runnable from scripts/stories/build.ts.
 */
import type { ResolvedScene, Scene, Sentence } from "./types";

const normalize = (text: string) => text.replaceAll("**", "").replace(/\s+/g, " ").trim();

/**
 * Resolves each scene's `from` snippet to a sentence index. Scenes are read
 * in order, each one searched for after the previous scene's start, so a
 * repeated line can still be targeted (with `nth` if needed). Throws with the
 * unmatched snippet when one isn't found.
 */
export function resolveScenes(scenes: Scene[], sentences: Sentence[]): ResolvedScene[] {
  const texts = sentences.map((s) => normalize(s.text));
  const seen = new Set<string>();
  let cursor = 0;

  return scenes.map(({ from, nth = 1, ...scene }, sceneIndex) => {
    if (seen.has(scene.id)) throw new Error(`scenes.json: duplicate scene id "${scene.id}"`);
    seen.add(scene.id);

    const snippet = normalize(from ?? "");
    let remaining = nth;
    let start = -1;
    for (let i = cursor; i < texts.length && snippet; i++) {
      if (texts[i].startsWith(snippet) && --remaining === 0) {
        start = i;
        break;
      }
    }
    if (start === -1) {
      const after = cursor > 0 ? ` after ${sentences[cursor - 1].id}` : "";
      throw new Error(
        `scenes.json: scene #${sceneIndex + 1} "${scene.id}" — no sentence${after} begins with:\n  "${from}"${nth > 1 ? ` (match ${nth})` : ""}`
      );
    }
    cursor = start + 1;
    return { ...scene, start };
  });
}

/**
 * The `from` (and `nth` when needed) for a scene starting at `index`, given
 * where the previous scene starts: the shortest 4 to 6 word prefix that finds
 * this sentence first.
 */
export function anchorFor(
  sentences: Sentence[],
  index: number,
  previousStart: number
): Pick<Scene, "from" | "nth"> {
  const texts = sentences.map((s) => normalize(s.text));
  const words = texts[index].split(" ");
  const matchesBefore = (snippet: string) => {
    let count = 0;
    for (let i = previousStart + 1; i < index; i++) if (texts[i].startsWith(snippet)) count++;
    return count;
  };

  let from = texts[index];
  for (let n = Math.min(4, words.length); n <= Math.min(6, words.length); n++) {
    from = words.slice(0, n).join(" ");
    if (matchesBefore(from) === 0) return { from };
  }
  const nth = matchesBefore(from) + 1;
  return nth > 1 ? { from, nth } : { from };
}

/** Index into scenes of the scene a sentence belongs to, or -1 (before any) */
export function sceneIndexAt(scenes: ResolvedScene[], sentenceIndex: number) {
  let found = -1;
  for (let i = 0; i < scenes.length && scenes[i].start <= sentenceIndex; i++) found = i;
  return found;
}
