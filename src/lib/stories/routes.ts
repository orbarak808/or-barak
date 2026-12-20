/**
 * The URL segment the library lives under (/library, /library/<collection>,
 * /library/<collection>/<piece>). Renaming it means changing this and the
 * src/app/<segment> folder name together.
 */
export const LIBRARY_SEGMENT = "library";

export const libraryPath = () => `/${LIBRARY_SEGMENT}`;
export const collectionPath = (collection: string) => `/${LIBRARY_SEGMENT}/${collection}`;
export const piecePath = (collection: string, piece: string) =>
  `/${LIBRARY_SEGMENT}/${collection}/${piece}`;

/** Folder stories (scenes, Watch mode) live in this collection */
export const STORIES_COLLECTION = "stories";
export const storyPath = (slug: string) => piecePath(STORIES_COLLECTION, slug);
