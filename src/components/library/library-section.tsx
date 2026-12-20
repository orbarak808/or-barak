import Image from "next/image";
import Link from "next/link";
import { Headphones } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/scroll-reveal";
import { SectionHeading, textLinkClasses } from "@/components/home/section-heading";
import { frankRuhl } from "@/components/story/fonts";
import { collectionPath, libraryPath, piecePath } from "@/lib/stories/routes";
import type { Collection, FeaturedPiece } from "@/lib/library/types";
import { FloatingLetters } from "./floating-letters";
import { draftBadgeClasses, focusClasses, labelClasses, metaClasses, padNumber, pieceLangProps, rowLinkClasses } from "./styles";
import "./library.css";

/**
 * The floating Hebrew letters behind the featured piece. Being tried out:
 * set to false to turn them off.
 */
const SHOW_FLOATING_LETTERS = false;

/**
 * The landing page's library section: a smaller heading, then the newest
 * piece full-bleed (its title and opening lines over its slowly drifting
 * cover, Hebrew letters floating between the two), then the collections as
 * a thin list.
 */
export async function LibrarySection({
  collections,
  featured
}: {
  collections: Collection[];
  featured: FeaturedPiece | null;
}) {
  const t = await getTranslations();
  if (!collections.length) return null;

  return (
    <div className={cn(frankRuhl.variable, "py-12 md:py-16 lg:py-20")}>
      <Container>
        <div className='mx-auto max-w-7xl'>
          <SectionHeading
            size='sm'
            eyebrow={t("library_eyebrow")}
            title={t("library_title")}
            aside={
              <Link href={libraryPath()} className={cn(textLinkClasses, focusClasses)}>
                {t("library_enter")}
              </Link>
            }
          />
        </div>
      </Container>

      {featured && <FeaturedBlock featured={featured} />}

      <Container>
        <ol className='mx-auto mt-10 max-w-7xl border-b border-[#EDE6D8]/10 md:mt-14'>
          {collections.map((collection, i) => (
            <li key={collection.slug}>
              <Link
                href={collectionPath(collection.slug)}
                className={cn(rowLinkClasses, "items-center gap-x-6 py-4 md:py-5")}
              >
                <span className={cn(labelClasses, "w-8 shrink-0 tabular-nums text-[#D4AF37]")}>{padNumber(i + 1)}</span>
                <span className='min-w-0 flex-1 font-serif text-[24px] leading-tight text-[#EDE6D8] transition-colors group-hover:text-[#D4AF37] group-focus-visible:text-[#D4AF37] md:text-[28px]'>
                  {collection.title}
                </span>
                <span className={cn(labelClasses, "hidden w-32 shrink-0 text-[#9C9588] sm:block")}>{collection.kind}</span>
                <span className={cn(metaClasses, "shrink-0 text-end sm:w-28")}>
                  {/* Visitors only see what is published; a collection
                      without any shows only under `next dev`, marked Draft */}
                  {collection.publishedCount > 0 ? (
                    t("library_piece_count", { count: collection.publishedCount })
                  ) : (
                    <span className={draftBadgeClasses}>{t("library_draft")}</span>
                  )}
                </span>
                <span
                  aria-hidden='true'
                  className='hidden shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-1 md:block'
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Container>
    </div>
  );
}

async function FeaturedBlock({ featured }: { featured: FeaturedPiece }) {
  const t = await getTranslations();
  const { piece, collectionTitle, image, video, opening } = featured;
  const rtl = piece.dir === "rtl";
  const href = piecePath(piece.collection, piece.slug);
  const label = [collectionTitle, piece.place, t("library_new")].filter(Boolean) as string[];

  return (
    <div
      {...pieceLangProps(piece.lang)}
      className={cn(
        "lib-featured relative mt-10 flex h-[85svh] min-h-[560px] overflow-hidden md:mt-14 md:h-[80vh]",
        rtl ? "lib-featured-rtl" : "lib-featured-ltr"
      )}
    >
      {/* The image (or loop), drifting very slowly, and its scrim: faded
          together into the page above and below */}
      <div aria-hidden='true' className='lib-featured-media absolute inset-0'>
        {video ? (
          <video
            className='h-full w-full object-cover'
            src={video}
            poster={image}
            autoPlay
            muted
            loop
            playsInline
            preload='metadata'
          />
        ) : image ? (
          <div className='lib-drift absolute inset-0'>
            <Image src={image} alt='' fill sizes='100vw' className='object-cover' />
          </div>
        ) : null}
        <div className='lib-featured-scrim absolute inset-0' />
      </div>

      <FloatingLetters enabled={SHOW_FLOATING_LETTERS} className='lib-featured-letters' />

      <Container className='relative flex w-full items-end pb-12 md:items-center md:pb-0'>
        <div className='mx-auto w-full max-w-7xl md:pt-[12vh]'>
          <Reveal className='max-w-[52rem]'>
            <p className={cn(labelClasses, "flex flex-wrap items-center gap-x-3 gap-y-1 text-[#D4AF37]")}>
              {label.map((part, i) => (
                <span key={i} className='flex items-center gap-3'>
                  {i > 0 && <span aria-hidden='true'>·</span>}
                  <bdi>{part}</bdi>
                </span>
              ))}
              {!piece.published && <span className={draftBadgeClasses}>{t("library_draft")}</span>}
            </p>

            <h3
              className={cn(
                "mt-5 text-[52px] leading-[1.02] text-[#EDE6D8] md:text-[96px]",
                piece.lang === "he" ? "lib-he font-light" : "font-serif tracking-[-0.01em]"
              )}
            >
              <Link href={href} className={cn(focusClasses, "transition-colors hover:text-[#D4AF37]")}>
                {piece.title}
              </Link>
            </h3>

            {opening.length > 0 && (
              <p
                className={cn(
                  "mt-6 text-[21px] leading-[1.6] text-[#EDE6D8]/90 md:mt-8 md:text-[28px]",
                  piece.lang === "he" ? "lib-he font-light" : "font-serif"
                )}
              >
                {opening.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            )}

            <div className='mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 md:mt-10'>
              <Link href={href} className={cn(textLinkClasses, focusClasses, "inline-flex min-h-11 items-end text-[15px]")}>
                {t("library_read_piece", { lang: piece.lang })}
              </Link>
              {piece.hasNarration && (
                <Link
                  href={href}
                  className={cn(textLinkClasses, focusClasses, "inline-flex min-h-11 items-end gap-2 text-[15px]")}
                >
                  <Headphones aria-hidden='true' className='mb-[3px] h-4 w-4 text-[#D4AF37]' />
                  {t("library_listen_piece", { lang: piece.lang })}
                </Link>
              )}
            </div>
          </Reveal>
        </div>
      </Container>
    </div>
  );
}
