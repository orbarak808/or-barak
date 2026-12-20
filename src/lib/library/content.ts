/**
 * Reads content/library/ from disk: the collections, each collection's piece
 * files and their frontmatter. No visibility rules here (see loader.ts), so
 * scripts/stories/build.ts can check every piece, drafts included.
 * Relative imports carry .ts so Node can run this directly.
 */
import fs from "node:fs";
import path from "node:path";
import { splitFrontmatter } from "./frontmatter.ts";
import type { CollectionConfig, PieceFrontmatter, PieceLang } from "./types";

export const LIBRARY_DIR = path.join(process.cwd(), "content", "library");
export const PUBLIC_DIR = path.join(process.cwd(), "public");

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// 01-chapter-one.he.md -> slug "chapter-one", lang "he". The number prefix
// is optional and only sorts the files in a folder; frontmatter `number`
// sets the order on the site.
const PIECE_FILE = /^(?:\d+-)?([a-z0-9]+(?:-[a-z0-9]+)*)\.(he|en)\.md$/;

export function readCollections(): CollectionConfig[] {
  const file = path.join(LIBRARY_DIR, "collections.json");
  if (!fs.existsSync(file)) return [];
  const list = JSON.parse(fs.readFileSync(file, "utf8")) as CollectionConfig[];
  const seen = new Set<string>();
  list.forEach((collection, i) => {
    if (!collection.slug || !SLUG.test(collection.slug)) {
      throw new Error(`collections.json entry ${i + 1}: "slug" must be lowercase letters, digits and dashes`);
    }
    if (seen.has(collection.slug)) throw new Error(`collections.json: duplicate slug "${collection.slug}"`);
    seen.add(collection.slug);
    if (!collection.title) throw new Error(`collections.json "${collection.slug}": missing "title"`);
    if (!collection.kind) throw new Error(`collections.json "${collection.slug}": missing "kind"`);
  });
  return list;
}

export type PieceFile =
  | {
      format: "markdown";
      collection: string;
      slug: string;
      file: string;
      fileLang: PieceLang;
    }
  | { format: "story"; collection: string; slug: string; dir: string };

/** Every piece in a collection folder: .md files, and story folders (a folder with meta.json) */
export function listPieceFiles(collection: string): PieceFile[] {
  const dir = path.join(LIBRARY_DIR, collection);
  if (!fs.existsSync(dir)) return [];
  const pieces: PieceFile[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name !== "generated" && fs.existsSync(path.join(dir, entry.name, "meta.json"))) {
        if (!SLUG.test(entry.name)) {
          throw new Error(
            `content/library/${collection}/${entry.name}: folder names must be lowercase letters, digits and dashes`
          );
        }
        pieces.push({
          format: "story",
          collection,
          slug: entry.name,
          dir: path.join(dir, entry.name)
        });
      }
      continue;
    }
    if (!entry.name.endsWith(".md") || entry.name.toLowerCase() === "readme.md") continue;
    const match = PIECE_FILE.exec(entry.name);
    if (!match) {
      throw new Error(
        `content/library/${collection}/${entry.name}: piece files are named <slug>.<he|en>.md, ` +
          `e.g. 04-the-desert.he.md (lowercase letters, digits and dashes)`
      );
    }
    pieces.push({
      format: "markdown",
      collection,
      slug: match[1],
      file: path.join(dir, entry.name),
      fileLang: match[2] as PieceLang
    });
  }
  const slugs = new Set<string>();
  for (const piece of pieces) {
    if (slugs.has(piece.slug))
      throw new Error(`content/library/${collection}: two pieces have the slug "${piece.slug}"`);
    slugs.add(piece.slug);
  }
  return pieces;
}

/** Reads and checks a .md piece. Throws with the file name on a problem. */
export function readMarkdownPiece(piece: Extract<PieceFile, { format: "markdown" }>): {
  frontmatter: PieceFrontmatter;
  body: string;
} {
  const where = `content/library/${piece.collection}/${path.basename(piece.file)}`;
  let parsed: ReturnType<typeof splitFrontmatter>;
  try {
    parsed = splitFrontmatter(fs.readFileSync(piece.file, "utf8"));
  } catch (error) {
    throw new Error(`${where}: ${error instanceof Error ? error.message : error}`);
  }
  const { data, body } = parsed;
  const text = (key: string) => (data[key] === undefined ? undefined : String(data[key]));

  if (!text("title")) throw new Error(`${where}: frontmatter needs a "title"`);
  if (typeof data.number !== "number")
    throw new Error(`${where}: frontmatter needs a "number" (its order in the collection)`);
  const lang = text("lang") ?? piece.fileLang;
  if (lang !== "he" && lang !== "en") throw new Error(`${where}: "lang" must be he or en`);
  if (data.published !== undefined && typeof data.published !== "boolean") {
    throw new Error(`${where}: "published" must be true or false`);
  }
  if (data.continues !== undefined && typeof data.continues !== "boolean") {
    throw new Error(`${where}: "continues" must be true or false`);
  }
  if (data.featured !== undefined && typeof data.featured !== "boolean") {
    throw new Error(`${where}: "featured" must be true or false`);
  }
  if (data.paragraphs !== undefined && data.paragraphs !== "lines") {
    throw new Error(`${where}: "paragraphs" can only be "lines" (every line is its own paragraph)`);
  }

  return {
    frontmatter: {
      title: text("title")!,
      number: data.number,
      date: text("date"),
      place: text("place"),
      cover: text("cover"),
      excerpt: text("excerpt"),
      openingFrom: text("openingFrom"),
      openingLines: typeof data.openingLines === "number" ? data.openingLines : undefined,
      lang,
      audio: text("audio"),
      published: data.published === true,
      paragraphs: data.paragraphs === "lines" ? "lines" : undefined,
      continues: data.continues === true,
      coverVideo: text("coverVideo"),
      featured: data.featured === true
    },
    body
  };
}

/**
 * A cover, image or audio path from content: absolute paths ("/...") and
 * URLs are used as written; a bare file name is looked up in the piece's own
 * folder, public/library/<collection>/<piece>/.
 */
export function resolveAsset(collection: string, slug: string, value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/") || /^https?:\/\//.test(value)) return value;
  return `/library/${collection}/${slug}/${value.replace(/^\.\//, "")}`;
}

/** The file on disk behind a public path, or null for URLs */
export function publicFile(publicPath: string) {
  if (!publicPath.startsWith("/")) return null;
  return path.join(PUBLIC_DIR, decodeURI(publicPath));
}

/** The sentences of a .md piece, written by `pnpm stories:build` (for alignment) */
export function sentencesFile(collection: string, slug: string) {
  return path.join(LIBRARY_DIR, collection, "generated", `${slug}.sentences.json`);
}

/** Narration timings of a .md piece, written by `pnpm stories:build` */
export function timingsFile(collection: string, slug: string) {
  return path.join(LIBRARY_DIR, collection, "generated", `${slug}.timings.json`);
}

/** The text each sentence had when it was recorded (the recording room writes it) */
export function narrationFile(collection: string, slug: string) {
  return path.join(LIBRARY_DIR, collection, "generated", `${slug}.narration.json`);
}
