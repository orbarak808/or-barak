import { getTranslations } from "next-intl/server";
import { SectionHeading, headingEm } from "@/components/home/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";
import type { SeriesView } from "@/lib/content/videography";
import { SeriesProgramme } from "./series-programme";

/**
 * A film series announced on the homepage: "Coming soon" over the series
 * title with its volume in the italic accent, the tagline with a quiet film
 * count beside it, then the series as a screen and a numbered programme.
 * (/videography shows a series as a grid of numbered cards instead.)
 */
export async function FilmSeriesBlock({ series }: { series: SeriesView }) {
  const t = await getTranslations();
  if (series.films.length === 0) return null;

  return (
    <div className='space-y-8 md:space-y-10'>
      <div className='space-y-5'>
        <SectionHeading
          eyebrow={t("films_coming_soon")}
          // Title and volume stay in English in every language
          title={
            <span lang='en'>
              {series.title} {headingEm(series.volume)}
            </span>
          }
        />
        <Reveal>
          <p className='flex flex-wrap items-baseline gap-x-4 gap-y-1 text-base leading-[1.65] text-[#B5AD9F] md:text-[17px]'>
            <span>{t(series.taglineKey)}</span>
            <span className='text-[13px] uppercase tracking-[0.18em] text-[#7E7668]'>
              {t("series_film_count", { count: series.films.length })}
            </span>
          </p>
        </Reveal>
      </div>
      <Reveal kind='image'>
        <SeriesProgramme
          films={series.films}
          label={`${series.title} ${series.volume}`}
          comingSoonLabel={t("films_coming_soon")}
        />
      </Reveal>
    </div>
  );
}
