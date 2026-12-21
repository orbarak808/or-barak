import { Container } from "@/components/ui/container";
import {
  btsPaVideos,
  comingSoonFilms,
  executiveProducerVideos,
  seriesViews,
  headProducerVideos,
  directedFilmedAndEdited
} from "@/lib/content/videography";
import { ComingSoonFilms } from "@/components/films/coming-soon-films";
import { Typography } from "@/components/ui/typography";
import { Reveal } from "@/components/ui/scroll-reveal";
import VideographyHeader from "./header";
import { VideoGrid } from "./video-grid";
import { VideoCarousel } from "./video-carousel";
import { VideoRolesSection } from "./video-roles-section";
import { getTranslations } from "next-intl/server";

/**
 * /videography, "Earlier work": the locked films first, one row per series
 * (the same numbered cards as the homepage), then every released film. Locked films
 * are left out of every other list, so their urls never reach the browser.
 */
const Videography = async () => {
  const t = await getTranslations();

  return (
    <div className='min-h-screen bg-black dark:bg-black overflow-x-hidden max-w-full'>
      <Container className='py-8 sm:py-12 md:py-16 lg:py-20'>
        <div className='max-w-7xl mx-auto space-y-12 sm:space-y-16 md:space-y-20 lg:space-y-24'>
          <VideographyHeader />

          {/* Locked: each series first, as on the homepage, numbered */}
          {seriesViews
            .filter((series) => series.films.length > 0)
            .map((series, index) => (
              <section key={series.slug} className='space-y-6 sm:space-y-8'>
                <Reveal className='text-center sm:text-left'>
                  <Typography
                    variant='h4'
                    as='h2'
                    className='uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium'
                  >
                    <span lang='en'>
                      {series.title} {series.volume}
                    </span>
                    {" · "}
                    {t("films_coming_soon")}
                  </Typography>
                </Reveal>
                <ComingSoonFilms films={series.films} eager={index === 0} />
              </section>
            ))}

          {comingSoonFilms.length > 0 && (
            <section className='space-y-6 sm:space-y-8'>
              <Reveal className='text-center sm:text-left'>
                <Typography
                  variant='h4'
                  as='h2'
                  className='uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium'
                >
                  {t("films_coming_soon")}
                </Typography>
              </Reveal>
              <ComingSoonFilms films={comingSoonFilms} />
            </section>
          )}

          {directedFilmedAndEdited.length > 0 && (
            <section className='space-y-6 sm:space-y-8'>
              <VideoGrid
                videos={directedFilmedAndEdited}
                title={t("videography_subtitle")}
              />
            </section>
          )}

          {headProducerVideos.length > 0 && (
            <section className='space-y-6 sm:space-y-8'>
              <VideoCarousel
                videos={headProducerVideos}
                title={t("videography_head_producer_videos")}
              />
            </section>
          )}

          <section
            id='credits'
            className='space-y-6 sm:space-y-8 scroll-mt-14 sm:scroll-mt-16'
          >
            <VideoRolesSection
              videos={btsPaVideos.concat(executiveProducerVideos)}
            />
          </section>
        </div>
      </Container>
    </div>
  );
};

export default Videography;
