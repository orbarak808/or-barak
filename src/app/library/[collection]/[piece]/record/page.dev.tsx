/**
 * Dev-only: the recording room for one piece. `.dev.tsx` is a page extension
 * only under `next dev` (see next.config.ts), so production builds have no
 * such route and none of its code.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecordingRoom } from "@/components/library/record/recording-room";
import { getRecordingScript, getStatus } from "@/lib/library/recording";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Recording room", robots: { index: false } };

export default async function RecordPage({ params }: { params: Promise<{ collection: string; piece: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { collection, piece } = await params;
  const script = getRecordingScript(collection, piece);
  if (!script) notFound();
  return <RecordingRoom script={script} initialStatus={await getStatus(script)} />;
}
