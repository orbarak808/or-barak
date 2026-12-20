/**
 * The opening lines of a piece, for the homepage: the first lines of the
 * body up to about `max` characters, cut at a line end (or, if the very first
 * line is longer, at a sentence end), never mid-word. Markup is stripped;
 * line breaks are kept. Pure.
 */
const SKIP = [/^\s*$/, /^##\s/, /^\s*---\s*$/, /^!\[[^\]]*\]\(.*\)\s*$/];
const SENTENCE_END = /[.?!…]+[״"”]*(?=\s|$)/g;

function clean(line: string) {
  return line
    .replace(/^>\s?/, "")
    .replace(/\*\*/g, "")
    .replace(/\\\*/g, "")
    .replace(/\*([^*\s][^*]*)\*/g, "$1")
    .replace(//g, "*")
    .trim();
}

export function openingLines(body: string, max = 220): string[] {
  const lines = body
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !SKIP.some((re) => re.test(line)))
    .map(clean)
    .filter(Boolean);
  const out: string[] = [];
  let length = 0;
  for (const line of lines) {
    if (length + line.length <= max) {
      out.push(line);
      length += line.length + 1;
      continue;
    }
    if (!out.length) out.push(cutLine(line, max));
    break;
  }
  return out;
}

/**
 * Chosen opening lines: `count` lines of the body, starting at the first line
 * that begins with `from` (frontmatter `openingFrom` / `openingLines`).
 * Empty when no line matches.
 */
export function openingLinesFrom(body: string, from: string, count = 3): string[] {
  const lines = body
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !SKIP.some((re) => re.test(line)))
    .map(clean)
    .filter(Boolean);
  const start = lines.findIndex((line) => line.startsWith(from.trim()));
  return start < 0 ? [] : lines.slice(start, start + count);
}

/** A first line that is too long on its own: the last sentence end that fits, else the last whole word */
function cutLine(line: string, max: number) {
  let end = 0;
  for (const match of line.matchAll(SENTENCE_END)) {
    const at = match.index + match[0].length;
    if (at > max) break;
    end = at;
  }
  if (end > max * 0.4) return line.slice(0, end);
  const space = line.lastIndexOf(" ", max);
  return `${line.slice(0, space > 0 ? space : max).trimEnd()}…`;
}
