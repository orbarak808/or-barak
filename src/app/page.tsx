import { AtmosphereSky } from "@/components/atmosphere-sky";
import Contact from "@/components/contact";
import Footer from "@/components/footer";
import { HeroSection } from "@/components/home";
import { ComingSoonFilms } from "@/components/films/coming-soon-films";
import { FilmSeriesBlock } from "@/components/films/film-series";
import { VideoCarousel } from "@/components/videography/video-carousel";
import { ViewMoreButton } from "@/components/home/view-more-button";
import {
  SectionHeading,
  textLinkClasses
} from "@/components/home/section-heading";
import { LibrarySection } from "@/components/library/library-section";
import { ImageGallery } from "@/components/photography/image-gallery";
import { Container } from "@/components/ui/container";
import { Reveal, ScrollRevealProvider } from "@/components/ui/scroll-reveal";
import {
  featuredPhotos,
  getAllPhotographyImages
} from "@/lib/content/photography";
import {
  comingSoonFilms,
  directedFilmedAndEdited,
  seriesViews
} from "@/lib/content/videography";
import { getFeaturedPiece, getLibrary } from "@/lib/library/loader";
import { SHOW_LIBRARY, librarySectionId } from "@/lib/content/homepage";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

// The layout supplies the title, description and share card
export const metadata: Metadata = { alternates: { canonical: "/" } };

const photoCount = getAllPhotographyImages().length;

export default async function Home() {
  const t = await getTranslations();

  return (
    // Pulled up under the fixed navbar: the hero is full-bleed from the top
    // of the window and the navbar sits transparent over it
    <div
      data-sky-root
      className='relative isolate -mt-14 sm:-mt-16 overflow-clip max-w-full'
    >
      <AtmosphereSky />
      <ScrollRevealProvider>
        <main id='main' tabIndex={-1} className='outline-none'>
        <section
          id='home'
          data-sky='hero'
          className='scroll-mt-14 sm:scroll-mt-16'
        >
          <HeroSection />
        </section>

        {/* The Library switch: src/lib/content/homepage.ts */}
        {SHOW_LIBRARY && (
        <section
          id={librarySectionId}
          data-sky='library'
          className='relative isolate scroll-mt-14 sm:scroll-mt-16'
        >
          <LibrarySection collections={getLibrary()} featured={getFeaturedPiece()} />
        </section>
        )}

        <section
          id='videography'
          data-sky='films'
          className='relative isolate scroll-mt-14 sm:scroll-mt-16'
        >
          <div
            aria-hidden='true'
            className='cinema-curtain cinema-curtain--left'
          />
          <div
            aria-hidden='true'
            className='cinema-curtain cinema-curtain--right'
          />
          <Container className='py-12 md:py-16 lg:py-20'>
            <div className='relative max-w-7xl mx-auto'>
              {/* The announcement: each series of locked films, numbered
                as episodes. Locked films reach the browser as title and
                poster only (src/lib/content/videography.ts). */}
              <div className='space-y-16 md:space-y-20'>
                {seriesViews.map((series) => (
                  <FilmSeriesBlock key={series.slug} series={series} />
                ))}
                {comingSoonFilms.length > 0 && (
                  <ComingSoonFilms films={comingSoonFilms} />
                )}
              </div>

              {/* Quieter: released films in a carousel, playable */}
              {directedFilmedAndEdited.length > 0 && (
                <div className='mt-16 space-y-8 border-t border-[#2A2520] pt-12 md:mt-24 md:pt-16'>
                  <SectionHeading
                    size='sm'
                    title={t("films_earlier_work")}
                    aside={
                      <Link
                        href='/videography'
                        className={`${textLinkClasses} inline-flex min-h-11 items-end`}
                      >
                        {t("films_all_link")}
                      </Link>
                    }
                  />
                  <Reveal>
                    <VideoCarousel
                      videos={directedFilmedAndEdited}
                      label={t("films_earlier_work")}
                      compact
                    />
                  </Reveal>
                </div>
              )}
            </div>
          </Container>
        </section>

        <section
          id='photography'
          data-sky='photography'
          className='relative isolate scroll-mt-14 sm:scroll-mt-16'
        >
          <div aria-hidden='true' className='camera-viewfinder' />
          <Container className='py-12 md:py-16 lg:py-20'>
            <div className='relative max-w-7xl mx-auto space-y-10 md:space-y-12'>
              <SectionHeading
                eyebrow={t("photography_title")}
                title={t("home_photography_title")}
              />
              <ImageGallery images={featuredPhotos} columns={3} />
            </div>
            <Reveal className='mt-12 flex justify-center'>
              <ViewMoreButton href='/photography'>
                {t("home_photography_view_all")} ({photoCount})
              </ViewMoreButton>
            </Reveal>
          </Container>
        </section>

        <section
          id='about'
          data-sky='about'
          className='relative isolate scroll-mt-14 sm:scroll-mt-16'
        >
          <div aria-hidden className='about-backdrop'>
            <Image
              src='/images/herophoto.webp'
              alt=''
              width={1600}
              height={899}
              className='absolute inset-0 h-full w-full object-cover object-[51%_30%] md:object-[55%_30%]'
            />
          </div>
          <Container size='narrow' className='py-12 md:py-16 lg:py-20'>
            <div className='max-w-2xl mx-auto space-y-8 sm:space-y-10'>
              <SectionHeading title={t("home_about_title")} />
              <Reveal>
                <p className='text-[17px] sm:text-lg leading-[1.65] text-[#CFC7B8]'>
                  {t("home_about_content")}
                </p>
              </Reveal>
              <div className='space-y-5 sm:space-y-6'>
                {[
                  {
                    verb: t("home_about_skill_create"),
                    detail: t("home_about_skill_create_detail")
                  },
                  {
                    verb: t("home_about_skill_lead"),
                    detail: t("home_about_skill_lead_detail")
                  },
                  {
                    verb: t("home_about_skill_build"),
                    detail: t("home_about_skill_build_detail")
                  }
                ].map(({ verb, detail }, i) => (
                  <Reveal
                    key={verb}
                    delay={i * 0.08}
                    className='flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4'
                  >
                    <span className='w-20 shrink-0 text-[13px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]'>
                      {verb}
                    </span>
                    <span className='text-[15px] sm:text-base text-[#B5AD9F]'>
                      {detail}
                    </span>
                  </Reveal>
                ))}
              </div>
            </div>
          </Container>
        </section>

        <section
          id='contact'
          data-sky='contact'
          className='scroll-mt-14 sm:scroll-mt-16'
        >
          <Contact className='bg-transparent dark:bg-transparent' />
        </section>

        </main>

        {/* The landing page's footer lives inside the sky (the root layout
          skips it here); it ends on the contact stop */}
        <Footer className='border-t-0 bg-transparent dark:bg-transparent' />
      </ScrollRevealProvider>
    </div>
  );
}
