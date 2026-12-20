import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { textLinkClasses } from "@/components/home/section-heading";
import { collectionPath, libraryPath, piecePath } from "@/lib/stories/routes";
import type { Collection, MarkdownPiece, PieceSummary } from "@/lib/library/types";
import { BodyBlocks } from "./body-blocks";
import { CopyLink } from "./copy-link";
import { NarratedPiece } from "./narrated-piece";
import { SceneLayer } from "./scene-layer";
import {
  draftBadgeClasses,
  focusClasses,
  labelClasses,
  metaClasses,
  padNumber,
  pieceLangProps,
  titleFontClass
} from "./styles";
import "./library.css";

/** The body column's id: the scene rail tracks it */
const BODY_ID = "piece-body";

/** The page for one written piece: header, one centred column, the way on */
export async function ReadingPage({
  piece,
  collection,
  next
}: {
  piece: MarkdownPiece;
  collection: Collection;
  next: (PieceSummary & { collectionTitle: string }) | null;
}) {
  const t = await getTranslations();
  const details = [piece.date, piece.place].filter(Boolean).join(" · ");
  // The whole page follows the piece's direction: a Hebrew piece reads right
  // to left from the back link down. Arrows point the way you'd move.
  const rtl = piece.dir === "rtl";
  const back = rtl ? "→" : "←";
  const forward = rtl ? "←" : "→";

  const cover = piece.cover ? (
    // Fixed frame: the space is reserved before the image arrives. Keyed:
    // the narrated page renders it among its own children.
    <div key='cover' className='relative mb-12 aspect-[3/2] w-full overflow-hidden bg-[#EDE6D8]/[0.03] sm:mb-16'>
      <Image src={piece.cover} alt='' fill priority sizes='(max-width: 708px) 100vw, 660px' className='object-cover' />
    </div>
  ) : null;

  return (
    // isolate: the scene light sits behind this page's text, above the page background
    <div dir={piece.dir} className='relative isolate px-6 pt-12 pb-24 sm:px-10 sm:pt-20'>
      {piece.scenes.length > 0 && <SceneLayer scenes={piece.scenes} lang={piece.lang} bodyId={BODY_ID} />}
      <div className='mx-auto max-w-[660px]'>
        <header className='mb-10 sm:mb-12'>
          <Link
            href={collectionPath(collection.slug)}
            className={cn(
              focusClasses,
              "inline-flex min-h-11 items-center text-sm text-[#9C9588] transition-colors hover:text-[#D4AF37]"
            )}
          >
            <span aria-hidden='true' className='me-2'>
              {back}
            </span>
            {collection.title}
          </Link>
          <p className={cn(labelClasses, "mt-6 flex items-center gap-3 text-[#D4AF37]")}>
            {t("library_number", { number: padNumber(piece.number) })}
            {!piece.published && <span className={draftBadgeClasses}>{t("library_draft")}</span>}
            {/* Development only: compiled out of production builds */}
            {process.env.NODE_ENV === "development" && (
              <Link
                href={`${piecePath(piece.collection, piece.slug)}/record`}
                className={cn(focusClasses, "ms-auto normal-case tracking-normal text-[#9C9588] hover:text-[#D4AF37]")}
              >
                Record narration
              </Link>
            )}
          </p>
          <h1
            {...pieceLangProps(piece.lang)}
            className={cn(
              titleFontClass(piece.lang),
              "mt-4 text-[44px] leading-[1.08] text-[#EDE6D8] sm:text-[60px]",
              piece.lang === "he" && "font-normal"
            )}
          >
            {piece.title}
          </h1>
          {details && (
            <p {...pieceLangProps(piece.lang)} className={cn(metaClasses, "mt-4")}>
              {details}
            </p>
          )}
        </header>

        {piece.narration ? (
          <div id={BODY_ID}>
            <NarratedPiece
              blocks={piece.blocks}
              narration={piece.narration}
              title={piece.title}
              lang={piece.lang}
              cover={cover}
            />
          </div>
        ) : (
          <>
            {cover}
            <div id={BODY_ID} {...pieceLangProps(piece.lang)} className='lib-prose'>
              <BodyBlocks blocks={piece.blocks} lang={piece.lang} />
            </div>
          </>
        )}

        <footer className='mt-32 border-t border-[#EDE6D8]/10 pt-10 sm:mt-44'>
          {piece.continues ? (
            // An unfinished piece: no "Next" yet, just a quiet promise
            <p className={cn(metaClasses, "lib-he mb-12 text-[17px]")}>{t("library_continues")}</p>
          ) : (
            next && (
              <nav aria-label={t("library_next")} className='mb-12'>
                <p className={cn(labelClasses, "text-[#D4AF37]")}>{t("library_next")}</p>
                <Link
                  href={piecePath(next.collection, next.slug)}
                  className={cn(focusClasses, "group mt-4 flex min-h-11 items-baseline justify-between gap-6")}
                >
                  <span className='min-w-0'>
                    <span className={cn(metaClasses, "block")}>
                      {next.collectionTitle} · {t("library_number", { number: padNumber(next.number) })}
                    </span>
                    <span
                      {...pieceLangProps(next.lang)}
                      className={cn(
                        titleFontClass(next.lang),
                        "mt-1 block text-[30px] leading-tight text-[#EDE6D8] transition-colors group-hover:text-[#D4AF37] sm:text-[36px]"
                      )}
                    >
                      {next.title}
                    </span>
                  </span>
                  <span
                    aria-hidden='true'
                    className='shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1'
                  >
                    {forward}
                  </span>
                </Link>
              </nav>
            )
          )}
          <div className='flex flex-wrap items-center justify-between gap-6'>
            <Link href={libraryPath()} className={cn(textLinkClasses, focusClasses)}>
              {t("library_return")}
            </Link>
            <CopyLink />
          </div>
        </footer>
      </div>
    </div>
  );
}
