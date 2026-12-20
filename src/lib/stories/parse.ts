/**
 * Story text -> sentences, and the estimated timings. Pure functions with no
 * imports beyond types, so scripts/stories/build.ts can run them directly
 * under Node's type stripping.
 */
import type { Range, Sentence, Timings } from "./types";

type Line = { text: string; letter: boolean };

// A sentence ends at . ? ! … (possibly repeated, e.g. "?!" or "...") plus
// any closing quote marks, when whitespace follows. Requiring the
// whitespace is what keeps numbers and inline punctuation intact.
const SENTENCE_END = /[.?!…]+[״"]*(?=\s)/g;

/** Strips `**` pairs, returning the plain text and the emphasised ranges */
function parseEmphasis(line: string): { text: string; emphasis: Range[] } {
  const parts = line.split("**");
  // An unpaired ** is kept as written
  if (parts.length % 2 === 0) return { text: line, emphasis: [] };
  let text = "";
  const emphasis: Range[] = [];
  parts.forEach((part, i) => {
    if (i % 2 === 1 && part) emphasis.push([text.length, text.length + part.length]);
    text += part;
  });
  return { text, emphasis };
}

/** Splits one line of plain text into [start, end) sentence ranges */
function splitLine(text: string): Range[] {
  const ranges: Range[] = [];
  let start = 0;
  for (const match of text.matchAll(SENTENCE_END)) {
    const end = match.index + match[0].length;
    ranges.push([start, end]);
    start = end;
    while (start < text.length && /\s/.test(text[start])) start++;
  }
  if (start < text.length) ranges.push([start, text.length]);
  return ranges.filter(([s, e]) => text.slice(s, e).trim().length > 0);
}

/**
 * Markup: blank line = paragraph, single line break = deliberate break,
 * `---` = section break, `>` = the letter (a bare `>` separates its
 * paragraphs), `**word**` = emphasis.
 */
export function parseStory(markdown: string): Sentence[] {
  const sentences: Sentence[] = [];
  let section = 0;
  let paragraph = 0;
  let lines: Line[] = [];

  const flush = () => {
    if (!lines.length) return;
    lines.forEach((line, lineIndex) => {
      const { text, emphasis } = parseEmphasis(line.text);
      const ranges = splitLine(text);
      ranges.forEach(([start, end], i) => {
        const sentence: Sentence = {
          id: `s${String(sentences.length + 1).padStart(3, "0")}`,
          section,
          paragraph,
          text: text.slice(start, end)
        };
        const local = emphasis
          .map(([s, e]): Range => [Math.max(s, start) - start, Math.min(e, end) - start])
          .filter(([s, e]) => e > s);
        if (local.length) sentence.emphasis = local;
        if (line.letter) sentence.style = "letter";
        if (i === ranges.length - 1 && lineIndex < lines.length - 1) {
          sentence.lineBreakAfter = true;
        }
        sentences.push(sentence);
      });
    });
    lines = [];
    paragraph++;
  };

  for (const raw of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (raw.trim() === "---") {
      flush();
      if (sentences.length && sentences[sentences.length - 1].section === section) section++;
      continue;
    }
    if (raw.startsWith(">")) {
      const text = raw.replace(/^>\s?/, "");
      if (text.trim() === "") flush();
      else lines.push({ text, letter: true });
      continue;
    }
    if (raw.trim() === "") flush();
    else lines.push({ text: raw, letter: false });
  }
  flush();
  return sentences;
}

/** Rebuilds the markdown from sentences; used to verify nothing was lost */
export function reconstructStory(sentences: Sentence[]): string {
  const withMarkers = (s: Sentence) => {
    let text = s.text;
    for (const [start, end] of [...(s.emphasis ?? [])].reverse()) {
      text = `${text.slice(0, start)}**${text.slice(start, end)}**${text.slice(end)}`;
    }
    return text;
  };

  let out = "";
  sentences.forEach((s, i) => {
    const prev = sentences[i - 1];
    const letterLine = (text: string) => (s.style === "letter" ? `> ${text}` : text);
    if (!prev) out += letterLine(withMarkers(s));
    else if (prev.section !== s.section) out += `\n\n---\n\n${letterLine(withMarkers(s))}`;
    else if (prev.paragraph !== s.paragraph) {
      const sep = prev.style === "letter" && s.style === "letter" ? "\n>\n" : "\n\n";
      out += sep + letterLine(withMarkers(s));
    } else if (prev.lineBreakAfter) out += `\n${letterLine(withMarkers(s))}`;
    else out += ` ${withMarkers(s)}`;
  });
  return `${out}\n`;
}

export function wordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}

export const ESTIMATE = {
  wordsPerSecond: 2.3,
  sentencePause: 0.35,
  paragraphPause: 0.9,
  /** The section break: about 1.5s of near-black in Watch mode */
  sectionPause: 1.5
};

/** Narration timings guessed from word counts, until a real alignment exists */
export function estimateTimings(sentences: Sentence[]): Timings {
  const timings: Timings = { _estimated: true };
  let t = 0;
  sentences.forEach((s, i) => {
    const duration = Math.max(wordCount(s.text) / ESTIMATE.wordsPerSecond, 0.8);
    const end = t + duration;
    timings[s.id] = [round(t), round(end)];
    const next = sentences[i + 1];
    t =
      end +
      (!next
        ? 0
        : next.section !== s.section
          ? ESTIMATE.sectionPause
          : next.paragraph !== s.paragraph
            ? ESTIMATE.paragraphPause
            : ESTIMATE.sentencePause);
  });
  return timings;
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
