import type { ResolvedScene } from "@/lib/stories/types";

export const STORY_COLORS = {
  bg: "#0C0907",
  deep: "#070504",
  text: "#EDE3D2",
  bright: "#FBF4E6",
  muted: "#B8AD9A",
  gold: "#E2B86A",
  labelGold: "#C9A25A",
  paper: "#F2E9D8",
  ink: "#2B2118"
} as const;

export const DEFAULT_DIM = 0.35;

/**
 * What plays wherever no scene is defined (with an empty scenes.json, the
 * whole story): a warm amber lamp glow on near-black, slowly drifting.
 */
export const AMBIENT_SCENE: ResolvedScene = {
  id: "__ambient",
  start: 0,
  media: { type: "placeholder", tone: "#D9963F", label: "ambient" },
  motion: "drift",
  layout: "overlay",
  dim: 0.15
};

export type StoryMode = "title" | "read" | "listen" | "watch";

export const PLAYBACK_RATES = [0.9, 1, 1.25] as const;
