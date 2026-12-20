/**
 * Dev-only: the recording room's API. Saves takes, room tone and the chosen
 * take per scene, joins the master, encodes the web file and imports a
 * cleaned master. The `.dev.ts` extension is only a page extension under
 * `next dev` (see next.config.ts), so production builds don't contain it.
 *
 * GET  ?status                                   -> RecordingStatus
 * GET  ?file=take&scene=N&take=K | master | enhanced | roomtone [&download=1]
 * POST FormData action=take (file, marks) | roomtone (file) | keep | discard
 *      (scene, take) | finish | import (file) | use (source)
 */
import fs from "node:fs";
import { NextResponse } from "next/server";
import {
  audioFile,
  discardTake,
  finishRecording,
  getRecordingScript,
  getStatus,
  importEnhanced,
  keepTake,
  saveRoomTone,
  saveTake,
  selectSource,
  type TakeMarks
} from "@/lib/library/recording";

type Params = { params: Promise<{ collection: string; piece: string }> };

async function script(params: Params["params"]) {
  if (process.env.NODE_ENV !== "development") return null;
  const { collection, piece } = await params;
  return getRecordingScript(collection, piece);
}

const notFound = () => NextResponse.json({ error: "Not available" }, { status: 404 });

export async function GET(request: Request, { params }: Params) {
  const piece = await script(params);
  if (!piece) return notFound();
  const url = new URL(request.url);
  if (url.searchParams.has("status")) return NextResponse.json(await getStatus(piece));

  const found = audioFile(
    piece,
    url.searchParams.get("file") ?? "",
    Number(url.searchParams.get("scene")) || undefined,
    Number(url.searchParams.get("take")) || undefined
  );
  if (!found) return notFound();
  const size = fs.statSync(found.file).size;
  const headers: Record<string, string> = {
    "Content-Type": found.type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store"
  };
  if (url.searchParams.has("download")) {
    const ext = found.file.split(".").pop();
    headers["Content-Disposition"] = `attachment; filename="${piece.piece}-${url.searchParams.get("file")}.${ext}"`;
  }
  // Ranges, so the room can seek inside a long master
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(stream(found.file, start, end), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) }
    });
  }
  return new Response(stream(found.file, 0, size - 1), { headers: { ...headers, "Content-Length": String(size) } });
}

function stream(file: string, start: number, end: number) {
  const reader = fs.createReadStream(file, { start, end });
  return new ReadableStream<Uint8Array>({
    start(controller) {
      reader.on("data", (chunk) => controller.enqueue(new Uint8Array(chunk as Buffer)));
      reader.on("end", () => controller.close());
      reader.on("error", (error) => controller.error(error));
    },
    cancel() {
      reader.destroy();
    }
  });
}

async function bytesOf(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof Blob)) throw new Error("Missing file");
  return new Uint8Array(await file.arrayBuffer());
}

export async function POST(request: Request, { params }: Params) {
  const piece = await script(params);
  if (!piece) return notFound();
  try {
    const form = await request.formData();
    const action = String(form.get("action"));
    const scene = Number(form.get("scene"));
    const take = Number(form.get("take"));
    switch (action) {
      case "take": {
        const marks = JSON.parse(String(form.get("marks"))) as Omit<TakeMarks, "take" | "scene">;
        return NextResponse.json({ take: saveTake(piece, scene, await bytesOf(form), marks) });
      }
      case "roomtone":
        saveRoomTone(piece, await bytesOf(form));
        return NextResponse.json({ ok: true });
      case "keep":
        keepTake(piece, scene, take);
        return NextResponse.json({ ok: true });
      case "discard":
        discardTake(piece, scene, take);
        return NextResponse.json({ ok: true });
      case "finish":
        return NextResponse.json(await finishRecording(piece));
      case "import": {
        const file = form.get("file");
        const ext = file instanceof File ? (file.name.split(".").pop() ?? "").toLowerCase() : "";
        return NextResponse.json(await importEnhanced(piece, await bytesOf(form), ext));
      }
      case "use": {
        const source = form.get("source") === "enhanced" ? "enhanced" : "master";
        return NextResponse.json(await selectSource(piece, source));
      }
      default:
        return NextResponse.json({ error: `Unknown action "${action}"` }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}
