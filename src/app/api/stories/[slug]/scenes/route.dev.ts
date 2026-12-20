/**
 * Dev-only: saves the scene editor's cue sheet to scenes.json and rebuilds
 * the story. The `.dev.ts` extension is only a page extension under
 * `next dev` (see next.config.ts), so production builds don't contain it.
 */
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { buildStory, readJson, storyDir } from "@/lib/stories/build";
import { anchorFor } from "@/lib/stories/scenes";
import type { ResolvedScene, Scene, Sentence } from "@/lib/stories/types";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  const { slug } = await params;
  let dir: string;
  try {
    dir = storyDir(slug);
  } catch {
    return NextResponse.json({ error: "Unknown story" }, { status: 404 });
  }
  const file = path.join(dir, "scenes.json");
  if (!fs.existsSync(file)) return NextResponse.json({ error: "Unknown story" }, { status: 404 });

  const body = (await request.json()) as { scenes?: ResolvedScene[] };
  const resolved = Array.isArray(body.scenes) ? [...body.scenes].sort((a, b) => a.start - b.start) : null;
  if (!resolved) return NextResponse.json({ error: "Expected { scenes: [...] }" }, { status: 400 });

  // Snippet anchors against the current text
  const sentences = readJson<Sentence[]>(path.join(dir, "generated", "sentences.json"));
  let previousStart = -1;
  const scenes: Scene[] = resolved.map(({ id, start, media, motion, layout, dim }) => {
    if (!sentences[start]) throw new Error(`Scene ${id}: no sentence ${start}`);
    const anchor = anchorFor(sentences, start, previousStart);
    previousStart = start;
    return { id, ...anchor, media, motion, layout, dim };
  });

  const previous = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, `${JSON.stringify(scenes, null, 2)}\n`);
  try {
    const result = buildStory(slug);
    return NextResponse.json({ scenes: result.scenes });
  } catch (error) {
    fs.writeFileSync(file, previous);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}
