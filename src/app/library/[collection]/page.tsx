import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionView } from "@/components/library/collection-view";
import { getCollection, getLibrary } from "@/lib/library/loader";
import { pageMetadata } from "@/lib/metadata";
import { LIBRARY_ROUTES_ENABLED } from "@/lib/content/homepage";

export const dynamicParams = false;

export function generateStaticParams() {
  if (!LIBRARY_ROUTES_ENABLED) return [];
  return getLibrary().map((collection) => ({ collection: collection.slug }));
}

export async function generateMetadata({ params }: PageProps<"/library/[collection]">): Promise<Metadata> {
  const collection = getCollection((await params).collection);
  return collection ? pageMetadata(collection.title, { description: collection.subtitle, image: collection.cover, path: `/library/${collection.slug}` }) : {};
}

export default async function CollectionPage({ params }: PageProps<"/library/[collection]">) {
  const collection = getCollection((await params).collection);
  if (!collection) notFound();
  return <CollectionView collection={collection} />;
}
