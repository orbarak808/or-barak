import { VideoRole } from "../enums/video-role.enum";

export interface VideoItem {
  role: VideoRole;
  title: string;
  url: string;
  /** e.g. "Short Film" */
  category?: string;
  /**
   * Held back for a later release: shown as a locked "Coming soon" card,
   * and the url is stripped on the server so it never reaches the browser.
   * Remove to release the film.
   */
  comingSoon?: boolean;
  /** Slug of the FilmSeries it belongs to (src/lib/content/videography.ts) */
  series?: string;
  /** Local still for a locked card, e.g. "/images/films/magic.jpg" */
  poster?: string;
  /**
   * Bump when the thumbnail is updated on YouTube — appended as a query param
   * to bust YouTube's CDN cache, which can serve a stale maxresdefault.
   */
  thumbnailVersion?: number;
}
