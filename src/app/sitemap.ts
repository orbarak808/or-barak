import type { MetadataRoute } from "next";
import { SHOW_LIBRARY } from "@/lib/content/homepage";
import { getLibrary } from "@/lib/library/loader";
import { SITE_URL } from "@/lib/metadata";

/**
 * The public pages only. The Library appears once its switch is on, and
 * then only published pieces (production never lists drafts).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/videography", "/photography", "/contact", "/privacy", "/accessibility"];
  if (SHOW_LIBRARY) {
    pages.push("/library");
    for (const collection of getLibrary()) {
      if (collection.pieces.length === 0) continue;
      pages.push(`/library/${collection.slug}`);
      for (const piece of collection.pieces) pages.push(`/library/${collection.slug}/${piece.slug}`);
    }
  }
  return pages.map((page) => ({ url: `${SITE_URL}${page === "/" ? "" : page}` }));
}
