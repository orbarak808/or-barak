import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { SectionHeading, eyebrowClasses } from "@/components/home/section-heading";
import { collectionPath, piecePath } from "@/lib/stories/routes";
import type { Collection } from "@/lib/library/types";
import { PieceMeta } from "./piece-meta";
import { focusClasses, labelClasses, metaClasses, padNumber, pieceLangProps, rowLinkClasses, titleFontClass } from "./styles";
import "./library.css";

/** /library: every collection, each with a plain index of its pieces */
export async function LibraryIndex({ collections }: { collections: Collection[] }) {
  const t = await getTranslations();

  return (
    <div className='px-6 pt-12 pb-24 sm:px-10 sm:pt-20'>
      <div className='mx-auto max-w-4xl'>
        <SectionHeading as='h1' eyebrow={t("library_eyebrow")} title={t("library_title")} />

        <div className='mt-14 space-y-20 md:mt-20 md:space-y-24'>
          {collections.map((collection) => (
            <section key={collection.slug} aria-labelledby={`collection-${collection.slug}`}>
              <p className={eyebrowClasses}>{collection.kind}</p>
              <h2 id={`collection-${collection.slug}`} className='mt-3 text-[36px] leading-[1.1] text-[#EDE6D8] md:text-[44px]'>
                <Link href={collectionPath(collection.slug)} className={cn(focusClasses, "transition-colors hover:text-[#D4AF37]")}>
                  {collection.title}
                </Link>
              </h2>
              {collection.subtitle && (
                <p className='mt-3 max-w-2xl font-serif text-[20px] leading-[1.4] text-[#B5AD9F] md:text-[22px]'>
                  {collection.subtitle}
                </p>
              )}

              {collection.pieces.length === 0 ? (
                <p className={cn(metaClasses, "mt-8")}>{t("library_empty")}</p>
              ) : (
                <ol className='mt-8 border-b border-[#EDE6D8]/10'>
                  {collection.pieces.map((piece) => (
                    <li key={piece.slug}>
                      <Link
                        href={piecePath(collection.slug, piece.slug)}
                        className={cn(rowLinkClasses, "flex-wrap items-baseline gap-x-5 gap-y-1 py-4")}
                      >
                        <span className={cn(labelClasses, "w-7 shrink-0 tabular-nums text-[#D4AF37]")}>{padNumber(piece.number)}</span>
                        <span
                          {...pieceLangProps(piece.lang)}
                          className={cn(
                            titleFontClass(piece.lang),
                            "min-w-0 text-[22px] leading-snug text-[#EDE6D8] transition-colors group-hover:text-[#D4AF37] group-focus-visible:text-[#D4AF37] md:text-[24px]"
                          )}
                        >
                          {piece.title}
                        </span>
                        <PieceMeta piece={piece} className='ms-12 basis-full sm:ms-auto sm:basis-auto' />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
