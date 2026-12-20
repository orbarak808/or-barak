/**
 * A deliberately small frontmatter reader: `key: value` lines between two
 * `---` lines at the top of the file. Values are strings, numbers or
 * true/false; quotes are optional; `#` starts a comment line; an empty value
 * means "not set". Pure, so scripts/stories/build.ts can run it under Node.
 */

export type FrontmatterValue = string | number | boolean;

export function splitFrontmatter(source: string): {
  data: Record<string, FrontmatterValue>;
  body: string;
} {
  const text = source.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (!match) return { data: {}, body: text };

  const data: Record<string, FrontmatterValue> = {};
  match[1].split("\n").forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith("#")) return;
    const colon = line.indexOf(":");
    if (colon <= 0) {
      throw new Error(`frontmatter line ${i + 2}: expected "key: value", got "${line}"`);
    }
    const key = line.slice(0, colon).trim();
    const raw = line.slice(colon + 1).trim();
    if (raw === "") return;
    data[key] = parseValue(raw);
  });
  return { data, body: text.slice(match[0].length) };
}

function parseValue(raw: string): FrontmatterValue {
  const quoted = /^(["'])([\s\S]*)\1$/.exec(raw);
  if (quoted) return quoted[2];
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}
