/**
 * Scene tones: the light behind the text while a scene is on screen.
 *
 * A scene heading picks one by name: `## The queue {tone=street}`. To add a
 * tone, add an entry here; nothing else needs to change. Each tone is two
 * soft glows (a main one high on the page, a second one lower and to the
 * side) over the page's near-black. Keep the colours dim: the glow is
 * blurred and sits behind body text, so contrast must stay high.
 *
 * Pure, so scripts/stories/build.ts can check tone names under Node.
 */
export type Tone = {
  /** The main glow, upper part of the page */
  primary: string;
  /** The second glow, lower and to the side */
  secondary: string;
};

export const TONES = {
  /** Deep blue-black: the street at night */
  night: {
    primary: "rgba(46, 70, 128, 0.42)",
    secondary: "rgba(24, 34, 74, 0.5)"
  },
  /** Warm sodium amber: streetlights */
  street: {
    primary: "rgba(196, 122, 38, 0.36)",
    secondary: "rgba(120, 66, 20, 0.42)"
  },
  /** Dim red: a doorway, a threshold */
  threshold: {
    primary: "rgba(150, 30, 34, 0.38)",
    secondary: "rgba(86, 16, 24, 0.45)"
  },
  /** Magenta and violet: inside the club */
  club: {
    primary: "rgba(170, 40, 140, 0.36)",
    secondary: "rgba(90, 44, 170, 0.42)"
  }
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof TONES;

export function isTone(name: string | undefined): name is ToneName {
  return Boolean(name && Object.hasOwn(TONES, name));
}
