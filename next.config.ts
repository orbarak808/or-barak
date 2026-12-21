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

/**
 * Content-Security-Policy: what the site really loads. Next's inline
 * bootstrap scripts need 'unsafe-inline' unless every page is rendered per
 * request with a nonce, which would end static rendering.
 */
function contentSecurityPolicy(dev: boolean) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Video thumbnails (YouTube) and the photographs (Google Drive, which
    // redirects to googleusercontent.com, lh3.google.com or
    // drive.usercontent.google.com depending on the file)
    "img-src 'self' data: blob: https://img.youtube.com https://i.ytimg.com https://drive.google.com https://lh3.google.com https://drive.usercontent.google.com https://*.googleusercontent.com",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    // The film player, loaded only after a click
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"])
  ].join("; ");
}

// Features the public site never uses. Autoplay, fullscreen, encrypted
// media and picture-in-picture stay available for the YouTube player.
const DISABLED_FEATURES = [
  "camera",
  "microphone",
  "geolocation",
  "payment",
  "usb",
  "serial",
  "hid",
  "bluetooth",
  "midi",
  "magnetometer",
  "display-capture",
  "idle-detection",
  "browsing-topics"
];
const permissionsPolicy = (allowMicrophone: boolean) =>
  DISABLED_FEATURES.map((feature) =>
    feature === "microphone" && allowMicrophone ? "microphone=(self)" : `${feature}=()`
  ).join(", ");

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
  async headers() {
    const dev = phase === PHASE_DEVELOPMENT_SERVER;
    const rules = [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: permissionsPolicy(false) },
          { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) }
        ]
      }
    ];
    // The recording room (dev only) needs the microphone; a later rule's
    // header replaces an earlier one with the same key
    if (dev) {
      rules.push({
        source: `/${LIBRARY_SEGMENT}/:collection/:piece/record`,
        headers: [{ key: "Permissions-Policy", value: permissionsPolicy(true) }]
      });
    }
    return rules;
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
