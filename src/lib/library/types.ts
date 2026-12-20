/**
 * The library's content model. Plain data only: everything here is read from
 * content/library/ and rendered by src/components/library/, so a redesign
 * never touches content and new content never touches components.
 */
import type { Sentence, StoryData } from "../stories/types";

export type PieceLang = "he" | "en";

/** One entry of content/library/collections.json */
export type CollectionConfig = {
  slug: string;
  title: string;
  subtitle?: string;
  /** Shown beside the title: "Journal", "Stories", "Essays" */
  kind: string;
  /** Optional collection image; defaults to its first piece's cover */
  cover?: string;
};

/** The frontmatter of a piece's .md file */
export type PieceFrontmatter = {
  title: string;
  number: number;
  date?: string;
  place?: string;
  cover?: string;
  excerpt?: string;
  /** Homepage opening lines: start at the body line that begins with this... */
  openingFrom?: string;
  /** ...and take this many lines (default 3) */
  openingLines?: number;
  lang: PieceLang;
  audio?: string;
  published: boolean;
  /** "lines": every line of the text is its own paragraph */
  paragraphs?: "lines";
  /** The story goes on: the page ends with "to be continued" instead of "Next" */
  continues: boolean;
  /** A short muted loop shown instead of the cover on the homepage */
  coverVideo?: string;
  /** Pins this piece as the homepage's featured piece (else: the newest) */
  featured: boolean;
};

/**
 * "markdown": a .md file, shown on the reading page.
 * "story": a folder story (story.he.md + meta.json + scenes.json), shown in
 * the story player with Read, Listen and Watch.
 */
export type PieceFormat = "markdown" | "story";

/** What lists and indexes need about a piece */
export type PieceSummary = {
  collection: string;
  slug: string;
  format: PieceFormat;
  title: string;
  number: number;
  date?: string;
  place?: string;
  /** Public path, resolved */
  cover?: string;
  /** Public path, resolved */
  coverVideo?: string;
  featured: boolean;
  excerpt?: string;
  lang: PieceLang;
  dir: "rtl" | "ltr";
  published: boolean;
  /** Has narration audio and sentence timings */
  hasNarration: boolean;
};

export type Collection = CollectionConfig & {
  /** Resolved: the configured cover, or the first visible piece's */
  cover?: string;
  /** Visible pieces in order: published ones, plus drafts in development */
  pieces: PieceSummary[];
  publishedCount: number;
  draftCount: number;
};

/** A `## heading {tone=name}` line: a scene, like a screenplay slug */
export type SceneHeading = {
  /** The anchor on the page: "scene-1" */
  id: string;
  /** 1, 2, 3... in reading order */
  number: number;
  title: string;
  /** A preset name from src/lib/library/tones.ts */
  tone?: string;
};

/** A piece's body, as blocks in reading order */
export type BodyBlock =
  | {
      type: "text";
      key: string;
      sentences: Sentence[];
      /** Story-wide indexes of the paragraphs that are dialogue */
      dialogue: number[];
    }
  | ({ type: "scene"; key: string } & SceneHeading)
  | { type: "break"; key: string }
  | {
      type: "image";
      key: string;
      src: string;
      alt: string;
      /** Intrinsic size when the file could be read (no layout shift) */
      width?: number;
      height?: number;
    };

export type Narration = {
  /** Public path of the audio file; missing until the recording exists
   * (the player then runs a silent preview over the timings) */
  audio?: string;
  /** Parallel to the body's sentences, in reading order */
  timings: [number, number][];
};

export type MarkdownPiece = PieceSummary & {
  format: "markdown";
  blocks: BodyBlock[];
  /** The scene headings, in order (empty when the piece has none) */
  scenes: SceneHeading[];
  continues: boolean;
  narration: Narration | null;
};

/** The homepage's featured piece */
export type FeaturedPiece = {
  piece: PieceSummary;
  collectionTitle: string;
  /** The piece's cover, else its collection's */
  image?: string;
  video?: string;
  /** The excerpt, or the first lines of the body (line breaks kept) */
  opening: string[];
};

export type PieceEntry =
  { format: "markdown"; piece: MarkdownPiece } | { format: "story"; summary: PieceSummary; story: StoryData };
