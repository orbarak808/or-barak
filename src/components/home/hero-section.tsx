"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Typewriter } from "../ui/typewriter";
import { videosSectionId } from "@/lib/content/homepage";
import { scrollToElement } from "@/components/home/scroll-handler";
import { useHeroVisibility } from "@/components/hero-visibility";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const heroVideo = "/videos/hero.mp4";
const heroVideoPortrait = "/videos/hero-portrait.mp4";
const heroPoster = "/videos/hero-poster.jpg";

export function HeroSection() {
  const t = useTranslations();
  const prefersReducedMotion = usePrefersReducedMotion();
  const entranceY = prefersReducedMotion ? 0 : 30;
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

  return (
    <section
      ref={sectionRef}
      className='relative h-[100svh] min-h-[560px] w-full overflow-hidden'
    >
      {/* Full-bleed loop. Phones get a centre-cropped portrait encode (a
          third of the bytes, and nothing off-screen to decode). The poster is
          the first frame, so the swap to motion is seamless. The scrims keep
          the type legible over bright skies and snow, then the whole stack
          fades out at the bottom into the shared sky. */}
      <div className='hero-media'>
        <video
          ref={videoRef}
          className='absolute inset-0 h-full w-full object-cover'
          poster={heroPoster}
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          preload='auto'
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-hidden
        >
          <source src={heroVideoPortrait} type='video/mp4' media='(max-aspect-ratio: 3/4)' />
          <source src={heroVideo} type='video/mp4' />
        </video>
        <div aria-hidden className='hero-scrim-side' />
        <div aria-hidden className='hero-scrim-fall' />
        <div aria-hidden className='hero-vignette' />
      </div>

      <div className='relative flex h-full flex-col justify-end px-6 pb-32 sm:px-10 md:pb-[9%] md:pl-[72px] md:pr-10'>
        <div className='flex flex-col gap-4 md:gap-5'>
          <motion.div
            initial={{ opacity: 0, y: entranceY }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3 }}
          >
            <Typewriter className='text-[13px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37] md:text-[14px]'>
              {t("home_hero_subtitle")}
            </Typewriter>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: entranceY }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.5 }}
            className='hero-name font-serif text-[64px] leading-[0.92] tracking-[-0.02em] text-[#EDE6D8] sm:text-[88px] md:text-[120px] lg:text-[152px]'
          >
            {t("home_hero_name")}
          </motion.h1>
        </div>
      </div>

      {/* WCAG 2.2.2: motion longer than five seconds needs a pause */}
      <motion.button
        type='button'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 1.2 }}
        onClick={togglePlayback}
        aria-label={playing ? "Pause background video" : "Play background video"}
        className='absolute bottom-6 right-6 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/20 text-white/75 backdrop-blur-sm transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] touch-manipulation md:bottom-10 md:right-10'
      >
        {playing ? (
          <svg viewBox='0 0 16 16' className='h-3.5 w-3.5' fill='currentColor' aria-hidden>
            <rect x='3' y='2' width='3.5' height='12' rx='1' />
            <rect x='9.5' y='2' width='3.5' height='12' rx='1' />
          </svg>
        ) : (
          <svg viewBox='0 0 16 16' className='ml-0.5 h-3.5 w-3.5' fill='currentColor' aria-hidden>
            <path d='M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z' />
          </svg>
        )}
      </motion.button>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className='absolute bottom-6 left-1/2 -translate-x-1/2 cursor-pointer touch-manipulation md:bottom-10'
        onClick={() => scrollToElement(videosSectionId)}
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className='flex flex-col items-center gap-2'
        >
          <span className='text-white/70 text-xs sm:text-sm md:text-base'>
            Scroll
          </span>
          <div className='w-5 h-8 sm:w-6 sm:h-10 border-2 border-white/30 rounded-full flex items-start justify-center p-1.5 sm:p-2'>
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className='w-1 h-1.5 sm:h-2 bg-white/70 rounded-full'
            />
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
