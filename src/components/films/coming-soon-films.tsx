import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Reveal } from "@/components/ui/scroll-reveal";
import type { LockedFilm } from "@/lib/content/videography";

/**
 * Films held back for a later release: one row of equal 16:9 stills, each
 * dimmed a little, titled underneath (a series' films with their episode
 * number in gold) and marked "Coming soon". Nothing here
 * plays or takes focus, and only the title and local poster are passed in:
 * a locked film's url never reaches the browser.
 *
 * 3 columns from lg, 2 from md; on phones a native swipe row.
 */
export async function ComingSoonFilms({
  films,
  eager = false
}: {
  films: LockedFilm[];
  /** At the top of a page: load the first row right away */
  eager?: boolean;
}) {
  const t = await getTranslations();
  if (films.length === 0) return null;

  return (
    <Reveal kind='image'>
      {/* On phones a swipe row: focusable, so the keyboard can scroll it */}
      <ul
        tabIndex={0}
        aria-label={t("films_coming_soon")}
        className='outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 md:focus-visible:ring-0 -mx-4 flex snap-x snap-mandatory gap-[14px] overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] sm:-mx-5 sm:scroll-px-5 sm:px-5 md:mx-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden'
      >
        {films.map((film, index) => (
          <li
            key={film.poster}
            className='w-[74vw] shrink-0 snap-start sm:w-[60vw] md:w-auto'
          >
            <figure className='flex flex-col gap-3'>
              <div className='relative aspect-video overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900'>
                <Image
                  src={film.poster}
                  alt=''
                  fill
                  loading={eager && index < 3 ? "eager" : undefined}
                  sizes='(max-width: 767px) 74vw, (max-width: 1023px) 50vw, 33vw'
                  className='object-cover brightness-75 saturate-[.8]'
                />
                <span className='absolute top-3 start-3 rounded-sm bg-[rgba(6,5,6,0.55)] px-2 py-1 text-[11px] font-medium uppercase leading-none tracking-[0.2em] text-[#EDE6D8]/90 backdrop-blur-[2px]'>
                  {t("films_coming_soon")}
                </span>
              </div>
              <figcaption className='flex items-baseline gap-3'>
                {film.episode !== undefined && (
                  <span className='shrink-0 text-[13px] font-semibold tabular-nums tracking-[0.14em] text-[#D4AF37]'>
                    {String(film.episode).padStart(2, "0")}
                  </span>
                )}
                <span className='font-serif text-[22px] leading-tight text-[#EDE6D8]'>
                  {film.title}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
