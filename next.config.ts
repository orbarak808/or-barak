import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";
import { LIBRARY_SEGMENT, storyPath } from "./src/lib/stories/routes";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// collections.json, piece files and their generated data, folder stories
const LIBRARY_FILES = [
  "./content/library/*.json",
  "./content/library/*/*.md",
  "./content/library/*/generated/*.json",
  "./content/library/*/*/*.{md,json}",
  "./content/library/*/*/generated/*.json"
];

const nextConfig = (phase: string): NextConfig => ({
  // Dev-only routes are named route.dev.ts / page.dev.tsx (the scene
  // editor's save endpoint, the recording room): page extensions only under
  // `next dev`, so production builds never contain them
  pageExtensions:
    phase === PHASE_DEVELOPMENT_SERVER
      ? ["dev.tsx", "dev.ts", "tsx", "ts", "jsx", "js"]
      : ["tsx", "ts", "jsx", "js"],
  // Library pages read content/library/ (and the landing page its list):
  // the text and data files only, never the narration masters in
  // <piece>/recording/ (large WAVs from the recording room)
  outputFileTracingIncludes: {
    "/": LIBRARY_FILES,
    [`/${LIBRARY_SEGMENT}/**`]: LIBRARY_FILES
  },
  outputFileTracingExcludes: {
    "**": ["./content/library/**/recording/**"]
  },
  redirects() {
    return [
      // The about page was folded into the landing page
      { source: "/about", destination: "/#about", permanent: true },
      // The old stories pages and the story player's first address now live
      // in the library
      { source: "/stories", destination: `/${LIBRARY_SEGMENT}`, permanent: true },
      { source: "/stories/:slug*", destination: `/${LIBRARY_SEGMENT}`, permanent: true },
      { source: "/writings", destination: `/${LIBRARY_SEGMENT}`, permanent: true },
      { source: "/writings/:slug", destination: storyPath(":slug"), permanent: true }
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "drive.google.com"
      },
      {
        protocol: "https",
        hostname: "img.youtube.com"
      }
    ]
  }
});

const config = (phase: string) => withNextIntl(nextConfig(phase));

export default config;
