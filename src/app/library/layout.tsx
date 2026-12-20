import { notFound } from "next/navigation";
import { frankRuhl } from "@/components/story/fonts";
import { LIBRARY_ROUTES_ENABLED } from "@/lib/content/homepage";

/**
 * Every library page can set Hebrew in Frank Ruhl Libre (--font-frank-ruhl).
 * While the Library switch (src/lib/content/homepage.ts) is off, every
 * /library address is a 404 in production; under `next dev` it still works.
 */
export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  if (!LIBRARY_ROUTES_ENABLED) notFound();
  return <div className={frankRuhl.variable}>{children}</div>;
}
