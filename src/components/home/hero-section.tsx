"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { videosSectionId } from "@/lib/content/homepage";
import { scrollToElement } from "@/components/home/scroll-handler";
import { useHeroVisibility } from "@/components/hero-visibility";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const heroVideo = "/videos/hero.mp4";
const heroVideoMobile = "/videos/hero-mobile.mp4";

export function HeroSection() {
  const t = useTranslations();
  const prefersReducedMotion = usePrefersReducedMotion();
  const entranceY = prefersReducedMotion ? 0 : 24;
  const sectionRef = useRef<HTMLElement>(null);
  const { setHeroVisibility } = useHeroVisibility();
  const videoRef = useRef<HTMLVideoElement>(null);
  // Mirrors the element's own play/pause events, so the button stays true
  // even when the browser blocks or pauses playback on its own
  const [playing, setPlaying] = useState(false);

  // Reduced motion: hold on the poster frame until the visitor presses play
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion) video.pause();
    else video.play().catch(() => {});
  }, [prefersReducedMotion]);

  const togglePlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }, []);

  // Report whether the hero is still on screen. The navbar shows the tagline
  // once the hero's bottom edge scrolls up under
  // the fixed navbar. The top margin is the navbar height plus a few px: an
  // element touching the boundary still counts as intersecting.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setHeroVisibility(entry.isIntersecting ? "in-view" : "out-of-view"),
      { rootMargin: "-72px 0px 0px 0px", threshold: 0 }
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      setHeroVisibility("absent");
    };
  }, [setHeroVisibility]);

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: entranceY },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] as const }
  });

  return (
    <section
      ref={sectionRef}
      className='relative h-[100svh] min-h-[560px] w-full overflow-hidden'
    >
      {/* Full-bleed loop: a 9:16 cut for phones, 16:9 for everything wider.
          Each <source> is gated by media, so a device downloads only its
          own. The poster (first frame of each cut) is a CSS background per
          breakpoint rather than poster=, which can't vary by screen; the swap
          to motion is seamless. The scrims keep the type legible over bright
          skies and snow, then the stack fades out into the shared sky. */}
      <div className='hero-media'>
        <video
          ref={videoRef}
          className='absolute inset-0 h-full w-full bg-[url(/videos/hero-mobile-poster.jpg)] bg-cover bg-center object-cover md:bg-[url(/videos/hero-poster.jpg)]'
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          preload='auto'
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-hidden
        >
          <source
            src={heroVideoMobile}
            type='video/mp4'
            media='(max-width: 767px)'
          />
          <source src={heroVideo} type='video/mp4' media='(min-width: 768px)' />
        </video>
        <div aria-hidden className='hero-scrim-fall' />
        <div aria-hidden className='hero-scrim-center' />
      </div>

      {/* A centred title card. The name already sits in the navbar, so the
          hero carries the line instead of repeating it. */}
      <div className='relative flex h-full flex-col items-center justify-center px-6 pt-10 text-center'>
        <motion.div
          {...rise(0.3)}
          className='flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.34em] text-[#D4AF37] md:gap-5 md:text-[13px]'
        >
          <span aria-hidden className='h-px w-8 bg-[#D4AF37]/60 md:w-14' />
          {t("home_hero_subtitle")}
          <span aria-hidden className='h-px w-8 bg-[#D4AF37]/60 md:w-14' />
        </motion.div>

        <motion.h1
          {...rise(0.5)}
          className='hero-title mt-6 max-w-[11ch] font-serif text-[52px] leading-[0.98] tracking-[-0.015em] text-[#EDE6D8] sm:text-[68px] md:mt-8 md:max-w-none md:text-[88px] lg:text-[108px]'
        >
          {t.rich("home_hero_headline", {
            em: (chunks) => <em className='italic text-[#E8D9B0]'>{chunks}</em>
          })}
        </motion.h1>

        <motion.p
          {...rise(0.7)}
          className='hero-title mt-5 max-w-[22ch] text-balance font-serif text-[19px] leading-[1.35] text-[#D9D1C2] md:mt-6 md:max-w-none md:text-[24px]'
        >
          {t("home_hero_goal")}
        </motion.p>

        <motion.button
          {...rise(0.9)}
          type='button'
          onClick={() => scrollToElement(videosSectionId)}
          className='mt-10 rounded-full border border-[#EDE6D8]/35 bg-black/15 px-7 py-3 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#EDE6D8] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] touch-manipulation md:mt-12'
        >
          {t("home_hero_cta")}
        </motion.button>
      </div>

      {/* Scroll cue: a thin line with a light running down it */}
      <motion.button
        type='button'
        aria-label='Scroll to films'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.4 }}
        onClick={() => scrollToElement(videosSectionId)}
        className='absolute bottom-6 left-1/2 flex h-14 w-8 -translate-x-1/2 justify-center touch-manipulation md:bottom-8'
      >
        <span className='relative h-full w-px overflow-hidden bg-white/20'>
          {!prefersReducedMotion && (
            <motion.span
              className='absolute left-0 top-0 h-1/3 w-px bg-[#EDE6D8]'
              animate={{ y: ["-100%", "300%"] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.4
              }}
            />
          )}
        </span>
      </motion.button>

      {/* WCAG 2.2.2: motion longer than five seconds needs a pause */}
      <motion.button
        type='button'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 1.4 }}
        onClick={togglePlayback}
        aria-label={
          playing ? "Pause background video" : "Play background video"
        }
        className='absolute bottom-6 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white/70 backdrop-blur-sm transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] touch-manipulation md:bottom-8 md:right-10'
      >
        {playing ? (
          <svg
            viewBox='0 0 16 16'
            className='h-3 w-3'
            fill='currentColor'
            aria-hidden
          >
            <rect x='3' y='2' width='3.5' height='12' rx='1' />
            <rect x='9.5' y='2' width='3.5' height='12' rx='1' />
          </svg>
        ) : (
          <svg
            viewBox='0 0 16 16'
            className='ml-0.5 h-3 w-3'
            fill='currentColor'
            aria-hidden
          >
            <path d='M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z' />
          </svg>
        )}
      </motion.button>
    </section>
  );
}
