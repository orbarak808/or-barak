/**
 * Recorded narration vs the current text. When a piece is recorded in the
 * recording room, the text of every sentence is saved beside its timings
 * (generated/<slug>.narration.json). If the text is edited later, this says
 * which sentences no longer match the recording. Pure, so
 * scripts/stories/build.ts runs it under Node.
 */

export type NarratedSentence = { id: string; text: string };

/** generated/<slug>.narration.json */
export type NarrationManifest = {
  recordedAt: string;
  /** The sentences as they were read, in order */
  sentences: NarratedSentence[];
};

export type NarrationIssue =
  | { kind: "changed"; id: string; recorded: string; current: string }
  | { kind: "added"; id: string; current: string }
  | { kind: "removed"; recordedId: string; recorded: string };

const norm = (text: string) => text.replace(/\s+/g, " ").trim();

/** The differences, in reading order (empty when the text still matches) */
export function compareNarration(recorded: NarratedSentence[], current: NarratedSentence[]): NarrationIssue[] {
  const a = recorded.map((s) => norm(s.text));
  const b = current.map((s) => norm(s.text));
  // Longest common subsequence of sentence texts
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const issues: NarrationIssue[] = [];
  let runA: number[] = [];
  let runB: number[] = [];
  const flush = () => {
    const pairs = Math.min(runA.length, runB.length);
    for (let k = 0; k < Math.max(runA.length, runB.length); k++) {
      if (k < pairs) {
        issues.push({
          kind: "changed",
          id: current[runB[k]].id,
          recorded: recorded[runA[k]].text,
          current: current[runB[k]].text
        });
      } else if (k < runA.length) {
        issues.push({ kind: "removed", recordedId: recorded[runA[k]].id, recorded: recorded[runA[k]].text });
      } else {
        issues.push({ kind: "added", id: current[runB[k]].id, current: current[runB[k]].text });
      }
    }
    runA = [];
    runB = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      flush();
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])) {
      runA.push(i++);
    } else {
      runB.push(j++);
    }
  }
  flush();
  return issues;
}

const clip = (text: string) => (text.length > 70 ? `${text.slice(0, 67)}…` : text);

/** The issues as lines for the build's output */
export function describeNarrationIssues(issues: NarrationIssue[]): string[] {
  return issues.map((issue) => {
    if (issue.kind === "changed") return `${issue.id} changed\n      recorded: «${clip(issue.recorded)}»\n      now:      «${clip(issue.current)}»`;
    if (issue.kind === "added") return `${issue.id} is new, not in the recording: «${clip(issue.current)}»`;
    return `recorded ${issue.recordedId} is no longer in the text: «${clip(issue.recorded)}»`;
  });
}

/**
 * Throws a readable error when recorded narration no longer fits the text.
 * `manifest` is null for pieces that were never recorded in the room.
 */
export function assertNarrationMatches(
  manifest: NarrationManifest | null,
  current: NarratedSentence[],
  where: string,
  fakeTimingsHint = "or pass --fake-timings to replace the recording's timings with estimates"
) {
  if (!manifest) return;
  const issues = compareNarration(manifest.sentences, current);
  if (!issues.length) return;
  throw new Error(
    [
      `${where}: the text changed after it was recorded (${manifest.recordedAt.slice(0, 10)}). ` +
        `${issues.length} sentence${issues.length === 1 ? " no longer matches" : "s no longer match"} the narration:`,
      ...describeNarrationIssues(issues).map((line) => `  · ${line}`),
      `  Re-record the scenes these sentences are in (the recording room), undo the text change, ${fakeTimingsHint}.`
    ].join("\n")
  );
}
