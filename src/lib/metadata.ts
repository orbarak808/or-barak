import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export const SITE_URL = "https://www.orbarak.net";

/**
 * Metadata for a page below the landing page: "<Page> | Or Barak" as the
 * title, the site description, and the shared Open Graph / Twitter card
 * (the image comes from app/opengraph-image.tsx). Child segments replace
 * the layout's openGraph and twitter objects wholesale (dropping the
 * file-based image too), so they are built in full here, pointing at the
 * same generated card.
 */
export async function pageMetadata(
  pageTitle?: string,
  options: {
    /** Replaces the site description (e.g. a library piece's excerpt) */
    description?: string;
    /** A public image path for the share card instead of the site default */
    image?: string;
    /** The page's own path, e.g. "/videography": its canonical address */
    path?: string;
  } = {}
): Promise<Metadata> {
  const t = await getTranslations();
  const title = pageTitle
    ? `${pageTitle} | ${t("home_hero_name")}`
    : t("site_title");
  const description = options.description ?? t("site_description");
  // The landing page gets the card from the opengraph-image/twitter-image
  // files directly; pages below it have to name it
  const shareImage = options.image
    ? { og: [{ url: options.image, alt: pageTitle ?? "" }], twitter: [options.image] }
    : pageTitle
    ? {
        og: [
          {
            url: "/opengraph-image",
            width: 1200,
            height: 630,
            alt: `${t("home_hero_name")}, ${t("home_hero_subtitle")}`
          }
        ],
        twitter: ["/twitter-image"]
      }
    : null;

  return {
    title: { absolute: title },
    description,
    ...(options.path !== undefined && { alternates: { canonical: options.path } }),
    openGraph: {
      type: "website",
      ...(options.path !== undefined && { url: options.path }),
      siteName: t("home_hero_name"),
      title,
      description,
      ...(shareImage && { images: shareImage.og })
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(shareImage && { images: shareImage.twitter })
    }
  };
}
