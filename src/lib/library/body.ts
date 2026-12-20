/**
 * A piece's Markdown body -> blocks (text, scene headings, section breaks,
 * images).
 *
 * Text goes through the same sentence parser as the folder stories
 * (src/lib/stories/parse.ts), so a narrated piece's sentence ids are stable
 * and its timings line up with what is on the page. Supported: paragraphs
 * (blank line), a deliberate line break (single newline), `## Scene
 * {tone=name}` scene headings, `---` section breaks, `>` quoted blocks,
 * `![alt](path)` images on their own line, `**strong**` and `*emphasis*`.
 * With `paragraphs: "lines"` every line is its own paragraph.
 *
 * Dialogue: a paragraph that starts with a quotation mark. If it leaves a
 * quote open, the next paragraph (when it doesn't open its own) carries on
 * the same speech until the quote closes.
 *
 * Pure (relative imports carry .ts), so scripts/stories/build.ts runs it
 * under Node.
 */
import { parseStory } from "../stories/parse.ts";
import type { Sentence } from "../stories/types";
import type { BodyBlock, SceneHeading } from "./types";

const IMAGE_LINE = /^!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)\s*$/;
const SCENE_LINE = /^##\s+(.*?)\s*(?:\{([^}]*)\})?\s*$/;

/** Opening marks that make a paragraph dialogue */
const OPENS_SPEECH = /^\s*[״"“„]/;
/**
 * A quotation mark, but not gershayim inside a word (כ״כ, התנ״ך): a ״ with a
 * Hebrew letter on both sides is an abbreviation, not a quote.
 */
const QUOTE_MARK = /[״"“”„]/g;
const HEBREW_LETTER = /[א-ת]/;

function countQuotes(text: string) {
  let n = 0;
  for (const match of text.matchAll(QUOTE_MARK)) {
    const i = match.index;
    const inWord = match[0] === "״" && HEBREW_LETTER.test(text[i - 1] ?? "") && HEBREW_LETTER.test(text[i + 1] ?? "");
    if (!inWord) n++;
  }
  return n;
}

/** Story-wide indexes of the dialogue paragraphs among these sentences */
function findDialogue(sentences: Sentence[]): number[] {
  const byParagraph = new Map<number, Sentence[]>();
  for (const s of sentences) {
    if (s.style === "letter") continue; // quoted blocks keep their own look
    byParagraph.set(s.paragraph, [...(byParagraph.get(s.paragraph) ?? []), s]);
  }
  const dialogue: number[] = [];
  let open = false;
  for (const [paragraph, list] of byParagraph) {
    const text = list.map((s) => s.text).join(" ");
    const starts = OPENS_SPEECH.test(text);
    if (starts || open) {
      dialogue.push(paragraph);
      // A new speech starts its own count; a continuation toggles the old one
      const odd = countQuotes(text) % 2 === 1;
      open = starts ? odd : !odd ? open : false;
    } else {
      open = false;
    }
  }
  return dialogue;
}

function parseScene(line: string, number: number): SceneHeading | null {
  const match = SCENE_LINE.exec(line);
  if (!match || !match[1]) return null;
  const attrs = Object.fromEntries(
    (match[2] ?? "")
      .split(/\s+/)
      .map((pair) => pair.split("="))
      .filter(([key, value]) => key && value)
  ) as Record<string, string>;
  return {
    id: `scene-${number}`,
    number,
    title: match[1],
    tone: attrs.tone || undefined
  };
}

export function parseBody(markdown: string, options: { paragraphs?: "lines" } = {}): BodyBlock[] {
  const blocks: BodyBlock[] = [];
  let chunk: string[] = [];
  let sentenceCount = 0;
  let paragraphOffset = 0;
  let section = 0;
  let sceneCount = 0;

  const flush = () => {
    const text = chunk.join("\n");
    chunk = [];
    if (!text.trim()) return;
    const parsed = parseStory(text);
    if (!parsed.length) return;
    const sentences: Sentence[] = parsed.map((s) => ({
      ...s,
      id: `s${String(++sentenceCount).padStart(3, "0")}`,
      section,
      paragraph: s.paragraph + paragraphOffset
    }));
    paragraphOffset = sentences[sentences.length - 1].paragraph + 1;
    blocks.push({
      type: "text",
      key: sentences[0].id,
      sentences,
      dialogue: findDialogue(sentences)
    });
  };

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.trim() === "---") {
      flush();
      // No break at the very top, and never two in a row
      if (blocks.length && blocks[blocks.length - 1].type !== "break") {
        blocks.push({ type: "break", key: `break-${blocks.length}` });
        section++;
      }
      continue;
    }
    if (line.startsWith("## ")) {
      const scene = parseScene(line, sceneCount + 1);
      if (scene) {
        flush();
        sceneCount++;
        blocks.push({ type: "scene", key: scene.id, ...scene });
        continue;
      }
    }
    const image = IMAGE_LINE.exec(line.trim());
    if (image) {
      flush();
      blocks.push({
        type: "image",
        key: `image-${blocks.length}`,
        alt: image[1],
        src: image[2]
      });
      continue;
    }
    chunk.push(line);
    // Every line its own paragraph: a blank line after each one
    if (options.paragraphs === "lines" && line.trim()) chunk.push("");
  }
  flush();
  while (blocks.length && blocks[blocks.length - 1].type === "break") blocks.pop();
  return blocks;
}

/** The body's sentences in reading order: what narration timings key on */
export function bodySentences(blocks: BodyBlock[]): Sentence[] {
  return blocks.flatMap((block) => (block.type === "text" ? block.sentences : []));
}

/** The body's scene headings, in order */
export function bodyScenes(blocks: BodyBlock[]): SceneHeading[] {
  return blocks.flatMap((block) =>
    block.type === "scene"
      ? [
          {
            id: block.id,
            number: block.number,
            title: block.title,
            tone: block.tone
          }
        ]
      : []
  );
}
