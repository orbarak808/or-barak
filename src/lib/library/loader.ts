import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { loadStory } from "@/lib/stories/loader";
import { STORIES_COLLECTION } from "@/lib/stories/routes";
import type { StoryMeta, Timings } from "@/lib/stories/types";
import { bodyScenes, bodySentences, parseBody } from "./body";
import {
  listPieceFiles,
  publicFile,
  readCollections,
  readMarkdownPiece,
  resolveAsset,
  timingsFile,
  type PieceFile
} from "./content";
import { readImageSize } from "./image-size";
import { openingLines, openingLinesFrom } from "./opening";
import type {
  BodyBlock,
  Collection,
  FeaturedPiece,
  MarkdownPiece,
  Narration,
  PieceEntry,
  PieceSummary
} from "./types";

/**
 * Drafts (published: false) and collections with nothing published show
 * only under `next dev`; production builds leave them out entirely.
 */
export const SHOW_DRAFTS = process.env.NODE_ENV === "development";

function readTimings(file: string): Timings | null {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as Timings;
}

function storyMeta(dir: string) {
  return JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")) as StoryMeta;
}

/** A collection-level path: absolute as written, a bare name in public/library/<collection>/ */
function collectionAsset(collection: string, value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/") || /^https?:\/\//.test(value)) return value;
  return `/library/${collection}/${value.replace(/^\.\//, "")}`;
}

function summarize(file: PieceFile): PieceSummary {
  if (file.format === "story") {
    // The story engine (src/lib/stories) reads its folders from one place
    if (file.collection !== STORIES_COLLECTION) {
      throw new Error(
        `content/library/${file.collection}/${file.slug}: story folders (meta.json + story.he.md) ` +
          `belong in content/library/${STORIES_COLLECTION}/`
      );
    }
    const meta = storyMeta(file.dir);
    const lang = meta.lang === "en" ? "en" : "he";
    return {
      collection: file.collection,
      slug: file.slug,
      format: "story",
      title: meta.title,
      number: meta.number ?? 1,
      date: meta.date,
      place: meta.place,
      cover: resolveAsset(file.collection, file.slug, meta.cover),
      excerpt: meta.excerpt ?? meta.subtitle,
      lang,
      dir: meta.dir ?? (lang === "he" ? "rtl" : "ltr"),
      published: meta.published === true,
      featured: meta.featured === true,
      hasNarration: Boolean(meta.audio)
    };
  }
  const { frontmatter } = readMarkdownPiece(file);
  return {
    collection: file.collection,
    slug: file.slug,
    format: "markdown",
    title: frontmatter.title,
    number: frontmatter.number,
    date: frontmatter.date,
    place: frontmatter.place,
    cover: resolveAsset(file.collection, file.slug, frontmatter.cover),
    coverVideo: resolveAsset(file.collection, file.slug, frontmatter.coverVideo),
    featured: frontmatter.featured,
    excerpt: frontmatter.excerpt,
    lang: frontmatter.lang,
    dir: frontmatter.lang === "he" ? "rtl" : "ltr",
    published: frontmatter.published,
    hasNarration: Boolean(frontmatter.audio) && fs.existsSync(timingsFile(file.collection, file.slug))
  };
}

/** Every visible collection, in collections.json order, each with its visible pieces */
export const getLibrary = cache((): Collection[] =>
  readCollections()
    .map((config): Collection => {
      const all = listPieceFiles(config.slug)
        .map(summarize)
        .sort((a, b) => a.number - b.number || a.slug.localeCompare(b.slug));
      const pieces = all.filter((piece) => piece.published || SHOW_DRAFTS);
      const publishedCount = all.filter((piece) => piece.published).length;
      return {
        ...config,
        cover: collectionAsset(config.slug, config.cover) ?? pieces.find((p) => p.cover)?.cover,
        pieces,
        publishedCount,
        draftCount: all.length - publishedCount
      };
    })
    .filter((collection) => collection.pieces.length > 0 || SHOW_DRAFTS)
);

export const getCollection = cache((slug: string) => getLibrary().find((c) => c.slug === slug) ?? null);

function withImageSizes(blocks: BodyBlock[], collection: string, slug: string): BodyBlock[] {
  return blocks.map((block) => {
    if (block.type !== "image") return block;
    const src = resolveAsset(collection, slug, block.src)!;
    const file = publicFile(src);
    const size = file ? readImageSize(file) : null;
    return { ...block, src, ...(size ?? {}) };
  });
}

/** The audio path if its file exists (URLs are trusted as written) */
function existingAudio(audio: string | undefined) {
  if (!audio) return undefined;
  const file = publicFile(audio);
  return !file || fs.existsSync(file) ? audio : undefined;
}

/** One visible piece, ready to render, or null */
export const getPiece = cache((collection: string, slug: string): PieceEntry | null => {
  const summary = getCollection(collection)?.pieces.find((p) => p.slug === slug);
  if (!summary) return null;

  if (summary.format === "story") {
    const story = loadStory(slug);
    if (!story) return null;
    // No recording on disk yet: the player runs its silent preview straight
    // away instead of requesting a file that isn't there
    const audio = existingAudio(story.meta.audio);
    return {
      format: "story",
      summary,
      story: { ...story, meta: { ...story.meta, audio } }
    };
  }

  const file = listPieceFiles(collection).find((p) => p.slug === slug);
  if (!file || file.format !== "markdown") return null;
  const { frontmatter, body } = readMarkdownPiece(file);
  const blocks = withImageSizes(parseBody(body, { paragraphs: frontmatter.paragraphs }), collection, slug);

  // Narration: an audio file plus timings for every sentence on the page
  let narration: Narration | null = null;
  const audio = resolveAsset(collection, slug, frontmatter.audio);
  const timings = audio ? readTimings(timingsFile(collection, slug)) : null;
  if (audio && timings) {
    const list = bodySentences(blocks).map((s) => timings[s.id]);
    if (list.length && list.every(Array.isArray)) {
      narration = {
        audio: existingAudio(audio),
        timings: list as [number, number][]
      };
    }
  }

  const piece: MarkdownPiece = {
    ...summary,
    format: "markdown",
    hasNarration: Boolean(narration),
    blocks,
    scenes: bodyScenes(blocks),
    continues: frontmatter.continues,
    narration
  };
  return { format: "markdown", piece };
});

/** The next piece: the following one in the collection, or the first piece of the next collection */
export function getNextPiece(collection: string, slug: string): (PieceSummary & { collectionTitle: string }) | null {
  const library = getLibrary();
  const at = library.findIndex((c) => c.slug === collection);
  if (at === -1) return null;
  const pieces = library[at].pieces;
  const index = pieces.findIndex((p) => p.slug === slug);
  if (index !== -1 && index + 1 < pieces.length) {
    return { ...pieces[index + 1], collectionTitle: library[at].title };
  }
  for (const next of library.slice(at + 1)) {
    if (next.pieces.length) return { ...next.pieces[0], collectionTitle: next.title };
  }
  return null;
}

/** [collection, piece] for every visible piece: the static routes */
export function listPieceParams() {
  return getLibrary().flatMap((c) => c.pieces.map((p) => ({ collection: c.slug, piece: p.slug })));
}

/**
 * The homepage's featured piece: in the first collection that has a visible
 * piece, the one pinned with `featured: true`, else the highest-numbered.
 * Visible means published (and, under `next dev`, drafts too).
 */
export const getFeaturedPiece = cache((): FeaturedPiece | null => {
  const collection = getLibrary().find((c) => c.pieces.length > 0);
  if (!collection) return null;
  const piece =
    collection.pieces.find((p) => p.featured) ??
    collection.pieces.reduce((newest, p) => (p.number > newest.number ? p : newest));

  const file = listPieceFiles(collection.slug).find((f) => f.slug === piece.slug);
  let opening: string[] = [];
  // Lines the author picked (openingFrom / openingLines) come first
  if (file?.format === "markdown") {
    const { frontmatter, body } = readMarkdownPiece(file);
    if (frontmatter.openingFrom) opening = openingLinesFrom(body, frontmatter.openingFrom, frontmatter.openingLines);
  }
  if (!opening.length && piece.excerpt) opening = [piece.excerpt];
  if (!opening.length) {
    if (file?.format === "markdown") opening = openingLines(readMarkdownPiece(file).body);
    else if (file?.format === "story") {
      const story = path.join(file.dir, `story.${piece.lang}.md`);
      if (fs.existsSync(story)) opening = openingLines(fs.readFileSync(story, "utf8"));
    }
  }

  return {
    piece,
    collectionTitle: collection.title,
    image: piece.cover ?? collection.cover,
    video: piece.coverVideo,
    opening
  };
});
