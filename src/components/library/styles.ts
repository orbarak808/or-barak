import { cn } from "@/lib/utils";
import type { PieceLang } from "@/lib/library/types";

/*
 * The library's shared classes, kept in one place so a later redesign is a
 * change here rather than across every screen. Colours are the site's own:
 * #EDE6D8 text, #D4AF37 gold, muted #B5AD9F / #9C9588.
 */

/** Small uppercase label (kind, "No. 01", "Listen") */
export const labelClasses = "text-[12px] font-semibold uppercase tracking-[0.22em]";

/** Muted secondary text (dates, places, counts) */
export const metaClasses = "text-[14px] leading-[1.5] text-[#9C9588]";

/** A full-width row link: thin rule above, gold on hover and focus */
export const rowLinkClasses =
  "group relative flex min-h-11 border-t border-[#EDE6D8]/10 outline-none transition-colors hover:border-[#D4AF37]/40 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]/80";

/** Visible keyboard focus for links and buttons in the library */
export const focusClasses =
  "outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]/80 focus-visible:ring-offset-4 focus-visible:ring-offset-[#060506]";

/** "01", "12": piece and collection numbers */
export const padNumber = (n: number) => String(n).padStart(2, "0");

/** Titles set in the piece's own language: Hebrew uses Frank Ruhl Libre */
export const titleFontClass = (lang: PieceLang) => (lang === "he" ? "lib-he" : "font-serif");

/** lang and dir for anything written in the piece's language */
export const pieceLangProps = (lang: PieceLang) => ({ lang, dir: lang === "he" ? "rtl" : "ltr" }) as const;

export const draftBadgeClasses = cn(
  labelClasses,
  "inline-block border border-[#9C9588]/40 px-1.5 py-0.5 text-[10px] text-[#9C9588]"
);
