import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LegalPage } from "@/components/legal/legal-page";
import { privacyNotice } from "@/lib/content/legal";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const doc = privacyNotice[(await getLocale()) === "he" ? "he" : "en"];
  return pageMetadata(doc.title, { description: doc.intro, path: "/privacy" });
}

export default function Page() {
  return <LegalPage documents={privacyNotice} />;
}
