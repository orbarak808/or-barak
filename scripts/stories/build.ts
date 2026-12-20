/**
 * pnpm stories:build [-- <slug>] [-- --fake-timings]
 *
 * 1. Folder stories (content/library/stories/<slug>/): splits the text into
 *    sentences, writes estimated timings where there is no real alignment,
 *    and checks every scenes.json anchor.
 * 2. The library (content/library/): reads every piece, drafts included, and
 *    checks its frontmatter, files and scene tones. Every .md piece gets its
 *    sentences and estimated narration timings in
 *    content/library/<collection>/generated/, so adding a recording later
 *    (`audio:` in the frontmatter) is all the Listen control needs.
 *
 * Exits non-zero on the first problem. See content/library/README.md.
 */
import fs from "node:fs";
import path from "node:path";
import { bodyScenes, bodySentences, parseBody } from "../../src/lib/library/body.ts";
import {
  listPieceFiles,
  publicFile,
  readCollections,
  readMarkdownPiece,
  resolveAsset,
  narrationFile,
  sentencesFile,
  timingsFile
} from "../../src/lib/library/content.ts";
import { assertNarrationMatches, type NarrationManifest } from "../../src/lib/library/narration-check.ts";
import { TONES, isTone } from "../../src/lib/library/tones.ts";
import { buildStory, listStorySlugs } from "../../src/lib/stories/build.ts";
import { estimateTimings, wordCount } from "../../src/lib/stories/parse.ts";
import type { Timings } from "../../src/lib/stories/types";

const args = process.argv.slice(2);
const fakeTimings = args.includes("--fake-timings");
const requested = args.filter((arg) => !arg.startsWith("--"));

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

// --- 1. folder stories ---
const slugs = requested.length ? requested.filter((s) => listStorySlugs().includes(s)) : listStorySlugs();
for (const slug of slugs) {
  try {
    const result = buildStory(slug, { fakeTimings });
    const words = result.sentences.reduce((n, s) => n + wordCount(s.text), 0);
    const last = result.timings[result.sentences[result.sentences.length - 1].id] as [number, number];
    console.log(
      [
        `✓ story ${slug}`,
        `  ${result.sentences.length} sentences, ${words} words`,
        `  timings: ${result.timings._estimated ? "estimated" : "aligned"}${result.timingsWritten ? " (written)" : ""}, ${(last[1] / 60).toFixed(1)} min`,
        `  scenes: ${result.scenes.length}`,
        `  text round-trip: ${result.roundTripOk ? "identical to story.he.md" : "MISMATCH"}`
      ].join("\n")
    );
    if (!result.roundTripOk) fail(`${slug}: sentences don't rebuild story.he.md exactly`);
  } catch (error) {
    fail(`story ${slug}\n${error instanceof Error ? error.message : error}`);
  }
}

// --- 2. the library ---
function warnMissing(where: string, label: string, publicPath: string | undefined) {
  const file = publicPath ? publicFile(publicPath) : null;
  if (file && !fs.existsSync(file)) console.warn(`  ! ${where}: ${label} not found: public${publicPath}`);
}

try {
  const collections = readCollections();
  if (!collections.length) fail("content/library/collections.json is missing or empty");
  for (const collection of collections) {
    const files = listPieceFiles(collection.slug);
    console.log(`✓ collection ${collection.slug}: ${files.length} piece${files.length === 1 ? "" : "s"}`);
    for (const file of files) {
      if (file.format === "story") continue; // built above
      if (requested.length && !requested.includes(file.slug)) continue;
      const where = `${collection.slug}/${file.slug}`;
      const { frontmatter, body } = readMarkdownPiece(file);
      const blocks = parseBody(body, { paragraphs: frontmatter.paragraphs });
      const sentences = bodySentences(blocks);
      warnMissing(where, "cover", resolveAsset(collection.slug, file.slug, frontmatter.cover));
      blocks.forEach((block) => {
        if (block.type === "image") warnMissing(where, "image", resolveAsset(collection.slug, file.slug, block.src));
      });

      const scenes = bodyScenes(blocks);
      for (const scene of scenes) {
        if (scene.tone && !isTone(scene.tone)) {
          fail(`${where}: scene "${scene.title}" has tone "${scene.tone}"; the tones are ${Object.keys(TONES).join(", ")} (src/lib/library/tones.ts)`);
        }
      }

      // Sentences (for aligning a recording) and timings, for every piece
      let narration = "";
      if (frontmatter.audio) {
        warnMissing(where, "audio (the player will run a silent preview)", resolveAsset(collection.slug, file.slug, frontmatter.audio));
      }
      if (sentences.length) {
        const sentencesOut = sentencesFile(collection.slug, file.slug);
        fs.mkdirSync(path.dirname(sentencesOut), { recursive: true });
        fs.writeFileSync(sentencesOut, `${JSON.stringify(sentences, null, 2)}\n`);
        const out = timingsFile(collection.slug, file.slug);
        const existing = fs.existsSync(out) ? (JSON.parse(fs.readFileSync(out, "utf8")) as Timings) : null;
        if (!existing || existing._estimated || fakeTimings) {
          fs.writeFileSync(out, `${JSON.stringify(estimateTimings(sentences), null, 2)}\n`);
          narration = ", timings estimated";
        } else {
          // Recorded in the recording room: say exactly which sentences changed
          const manifest = narrationFile(collection.slug, file.slug);
          assertNarrationMatches(
            fs.existsSync(manifest) ? (JSON.parse(fs.readFileSync(manifest, "utf8")) as NarrationManifest) : null,
            sentences,
            where
          );
          const missing = sentences.filter((s) => !Array.isArray(existing[s.id])).map((s) => s.id);
          if (missing.length) {
            fail(`${where}: generated/${file.slug}.timings.json has no timing for ${missing.join(", ")}. Re-align, or pass --fake-timings.`);
          }
          narration = ", timings aligned";
        }
      }
      const extras = [scenes.length && `${scenes.length} scenes`, frontmatter.continues && "continues"].filter(Boolean);
      console.log(
        `  ${frontmatter.published ? "·" : "· draft"} ${file.slug} (${frontmatter.lang}, ${sentences.length} sentences${narration}${extras.length ? `, ${extras.join(", ")}` : ""})`
      );
    }
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
