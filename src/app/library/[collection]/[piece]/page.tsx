import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReadingPage } from "@/components/library/reading-page";
import { StoryPlayer } from "@/components/story/story-player";
import { getCollection, getNextPiece, getPiece, listPieceParams } from "@/lib/library/loader";
import { pageMetadata } from "@/lib/metadata";
import { LIBRARY_ROUTES_ENABLED } from "@/lib/content/homepage";

export const dynamicParams = false;

export function generateStaticParams() {
  if (!LIBRARY_ROUTES_ENABLED) return [];
  return listPieceParams();
}

export async function generateMetadata({ params }: PageProps<"/library/[collection]/[piece]">): Promise<Metadata> {
  const { collection, piece } = await params;
  const entry = getPiece(collection, piece);
  if (!entry) return {};
  const summary = entry.format === "story" ? entry.summary : entry.piece;
  return pageMetadata(summary.title, { description: summary.excerpt, image: summary.cover, path: `/library/${collection}/${piece}` });
}

export default async function PiecePage({ params, searchParams }: PageProps<"/library/[collection]/[piece]">) {
  const { collection: collectionSlug, piece: pieceSlug } = await params;
  const entry = getPiece(collectionSlug, pieceSlug);
  const collection = getCollection(collectionSlug);
  if (!entry || !collection) notFound();

  // Folder stories keep their own player: Read, Listen, Watch. Its scene
  // editor (?edit=1) exists only under next dev; the short-circuit keeps
  // production pages from reading searchParams, so they stay static.
  if (entry.format === "story") {
    const editable = process.env.NODE_ENV === "development" && (await searchParams).edit === "1";
    return <StoryPlayer story={entry.story} editable={editable} />;
  }

  return <ReadingPage piece={entry.piece} collection={collection} next={getNextPiece(collectionSlug, pieceSlug)} />;
}
