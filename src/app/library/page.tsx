import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LibraryIndex } from "@/components/library/library-index";
import { getLibrary } from "@/lib/library/loader";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return pageMetadata(t("library_title"), { description: t("library_description"), path: "/library" });
}

export default function LibraryPage() {
  return <LibraryIndex collections={getLibrary()} />;
}
