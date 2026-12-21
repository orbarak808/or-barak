import { VideoRole } from "../enums/video-role.enum";

interface VideoBase {
  role: VideoRole;
  title: string;
  /** e.g. "Short Film" */
  category?: string;
  /** Slug of the FilmSeries it belongs to (src/lib/content/videography.ts) */
  series?: string;
  /**
   * Bump when the thumbnail is updated on YouTube — appended as a query param
   * to bust YouTube's CDN cache, which can serve a stale maxresdefault.
   */
  thumbnailVersion?: number;
}

/** A released film: playable, with its YouTube url */
export interface VideoItem extends VideoBase {
  url: string;
  comingSoon?: false;
  poster?: string;
}

/**
 * A film held back for a later release: shown as a locked "Coming soon"
 * card from its local poster and title. It has no url at all — the
 * repository is public, so the link stays out of it until release.
 */
export interface LockedVideoItem extends VideoBase {
  comingSoon: true;
  /** Local still, e.g. "/images/films/magic.jpg" */
  poster: string;
  url?: never;
}

export type VideographyEntry = VideoItem | LockedVideoItem;
