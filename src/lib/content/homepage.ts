/**
 * The Library switch. false: the homepage has no Library section, the
 * navbar has no Library link, and /library returns 404 in production (it
 * still works under `next dev`, for writing). true: all of it is back.
 */
export const SHOW_LIBRARY = false;

/** /library routes answer: always in development, in production only when the switch is on */
export const LIBRARY_ROUTES_ENABLED = SHOW_LIBRARY || process.env.NODE_ENV === "development";

// The landing section the hero's scroll cue moves to
export const librarySectionId = "library";

/** The first section after the hero: where the hero's scroll cue goes */
export const afterHeroSectionId = SHOW_LIBRARY ? librarySectionId : "videography";
