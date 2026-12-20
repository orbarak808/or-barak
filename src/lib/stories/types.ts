/**
 * The story manifest. Plain data only (no React), so the same files can
 * later drive another renderer (e.g. a linear Remotion export).
 */

/** content/library/stories/<slug>/meta.json (hand-written) */
export type StoryMeta = {
  title: string;
  subtitle?: string;
  author: string;
  /** Who reads the narration, shown in the player ("בקריינות אור ברק") */
  narrator?: string;
  lang: string;
  dir: "rtl" | "ltr";
  /** Public path of the narration, e.g. "/library/stories/milim/audio/milim.mp3".
   * Missing, or a 404, means the player runs on a simulated clock. */
  audio?: string;
  /** Estimated minutes, shown on the title card. Omit to have them computed
   * from the word count and timings. */
  readMinutes?: number;
  listenMinutes?: number;
  /** Library fields: order in the collection, and whether it shows in
   * production (false = development only) */
  number?: number;
  published?: boolean;
  date?: string;
  place?: string;
  cover?: string;
  excerpt?: string;
  /** Pins this story as the homepage's featured piece */
  featured?: boolean;
};

/** A [start, end) range of UTF-16 offsets into Sentence.text */
export type Range = [number, number];

/** generated/sentences.json, one entry per sentence */
export type Sentence = {
  id: string;
  /** Index of the section (sections are separated by `---`) */
  section: number;
  /** Story-wide paragraph index */
  paragraph: number;
  /** Exactly as written, without the `>` letter prefix and `**` markers */
  text: string;
  /** Ranges of text that were wrapped in `**` */
  emphasis?: Range[];
  /** "letter" for lines that start with `>` */
  style?: "letter";
  /** The sentence ends at a deliberate line break inside its paragraph */
  lineBreakAfter?: boolean;
};

/** generated/timings.json: sentence id -> [startSec, endSec] */
export type Timings = { _estimated?: boolean } & {
  [id: string]: [number, number] | boolean | undefined;
};

export type SceneMedia =
  | { type: "placeholder"; tone: string; label: string }
  | { type: "video"; src: string; srcVertical?: string; poster: string }
  | { type: "image"; src: string; srcVertical?: string }
  | { type: "none" };

export type SceneLayout = "split" | "overlay" | "intertitle" | "letter" | "breath";
export type SceneMotion = "pushIn" | "drift" | "none";

/** One entry of scenes.json (hand-written) */
export type Scene = {
  id: string;
  /** Snippet the starting sentence begins with */
  from: string;
  /** When the snippet matches more than once after the previous scene's
   * start, which match to use (1-based, default 1) */
  nth?: number;
  media: SceneMedia;
  motion?: SceneMotion;
  layout: SceneLayout;
  /** 0..1 darkening over media for legibility, default 0.35 */
  dim?: number;
};

/** A scene with its anchor resolved to a sentence index */
export type ResolvedScene = Omit<Scene, "from" | "nth"> & { start: number };

/** Everything the player needs, assembled on the server */
export type StoryData = {
  slug: string;
  meta: StoryMeta & { readMinutes: number; listenMinutes: number };
  sentences: Sentence[];
  /** Parallel to sentences: [startSec, endSec] */
  timings: [number, number][];
  timingsEstimated: boolean;
  scenes: ResolvedScene[];
};
