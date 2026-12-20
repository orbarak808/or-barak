import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { eyebrowClasses } from "@/components/home/section-heading";
import { libraryPath, piecePath } from "@/lib/stories/routes";
import type { Collection } from "@/lib/library/types";
import { PieceMeta } from "./piece-meta";
import { focusClasses, labelClasses, metaClasses, padNumber, pieceLangProps, rowLinkClasses, titleFontClass } from "./styles";
import "./library.css";

/** /library/<collection>: the collection's heading and its pieces, in order */
export async function CollectionView({ collection }: { collection: Collection }) {
  const t = await getTranslations();

  return (
    <div className='px-6 pt-12 pb-24 sm:px-10 sm:pt-20'>
      <div className='mx-auto max-w-4xl'>
        <Link
          href={libraryPath()}
          className={cn(focusClasses, "inline-flex min-h-11 items-center text-sm text-[#9C9588] transition-colors hover:text-[#D4AF37]")}
        >
          <span aria-hidden='true' className='me-2'>
            ←
          </span>
          {t("library_back")}
        </Link>

        <header className='mt-6'>
          <p className={eyebrowClasses}>{collection.kind}</p>
          <h1 className='mt-4 font-serif text-[44px] leading-[1.05] tracking-[-0.01em] text-[#EDE6D8] md:text-[64px]'>
            {collection.title}
          </h1>
          {collection.subtitle && (
            <p className='mt-4 max-w-2xl font-serif text-[22px] leading-[1.35] text-[#B5AD9F] md:text-[26px]'>
              {collection.subtitle}
            </p>
          )}
        </header>

        {collection.pieces.length === 0 ? (
          <p className={cn(metaClasses, "mt-14")}>{t("library_empty")}</p>
        ) : (
          <ol className='mt-12 border-b border-[#EDE6D8]/10 md:mt-16'>
            {collection.pieces.map((piece, index) => (
              <li key={piece.slug}>
                <Link
                  href={piecePath(collection.slug, piece.slug)}
                  className={cn(rowLinkClasses, "flex-col gap-5 py-7 sm:flex-row sm:items-start sm:gap-8 sm:py-8")}
                >
                  {piece.cover && (
                    <span className='relative block aspect-[3/2] w-full shrink-0 overflow-hidden bg-[#EDE6D8]/[0.03] sm:w-52'>
                      <Image
                        src={piece.cover}
                        alt=''
                        fill
                        // The first cover is the page's main image on phones
                        priority={index === 0}
                        sizes='(max-width: 639px) calc(100vw - 48px), 208px'
                        className='object-cover transition-opacity group-hover:opacity-90'
                      />
                    </span>
                  )}
                  <span className='flex min-w-0 flex-1 items-baseline gap-5'>
                    <span className={cn(labelClasses, "w-7 shrink-0 tabular-nums text-[#D4AF37]")}>{padNumber(piece.number)}</span>
                    <span className='min-w-0 flex-1'>
                      {/* The row stays in the site's direction; the title keeps its own
                          language inside it, so numbers and titles line up */}
                      <span className='block'>
                        <span
                          {...pieceLangProps(piece.lang)}
                          className={cn(
                            titleFontClass(piece.lang),
                            "text-[28px] leading-[1.15] text-[#EDE6D8] transition-colors group-hover:text-[#D4AF37] group-focus-visible:text-[#D4AF37] md:text-[34px]"
                          )}
                        >
                          {piece.title}
                        </span>
                      </span>
                      {piece.excerpt && (
                        <span className='mt-2 block max-w-xl text-[16px] leading-[1.6] text-[#B5AD9F]'>
                          <span {...pieceLangProps(piece.lang)} className={piece.lang === "he" ? "lib-he" : undefined}>
                            {piece.excerpt}
                          </span>
                        </span>
                      )}
                      <PieceMeta piece={piece} className='mt-3' />
                    </span>
                  </span>
                  <span aria-hidden='true' className='hidden shrink-0 self-center text-[#D4AF37] transition-transform group-hover:translate-x-1 sm:block'>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
