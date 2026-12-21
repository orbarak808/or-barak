import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LegalPage } from "@/components/legal/legal-page";
import { accessibilityStatement } from "@/lib/content/legal";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const doc = accessibilityStatement[(await getLocale()) === "he" ? "he" : "en"];
  return pageMetadata(doc.title, { description: doc.intro, path: "/accessibility" });
}

export default function Page() {
  return <LegalPage documents={accessibilityStatement} />;
}
