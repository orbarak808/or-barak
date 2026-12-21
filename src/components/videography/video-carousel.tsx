"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious
} from "@/components/ui/carousel";
import { VideoItem } from "@/lib/types/videography";
import { VideoCard } from "./video-card";
import { VideoDialog } from "./video-dialog";
import { Typography } from "@/components/ui/typography";
import { useBoolean } from "@/hooks/use-boolean";
import { cn } from "@/lib/utils";

interface VideoCarouselProps {
  videos: VideoItem[];
  title?: string;
  /** Names the carousel for screen readers when it has no visible title */
  label?: string;
  /** Smaller cards, for a row that sits under something louder */
  compact?: boolean;
}

// Horizontal wheel distance (px) that moves the carousel by one step, and
// how long one trackpad swipe is treated as a single gesture
const WHEEL_STEP = 40;
const WHEEL_LOCK_MS = 450;

/**
 * A row of playable film cards. Mouse drag and touch swipe come from
 * Embla; a sideways trackpad swipe moves it one step; on the keyboard each
 * card is a button (Enter plays it), the arrow keys move the row, and a
 * card scrolls into view when it takes focus. Previous / next arrows sit
 * under the row from md up.
 */
export function VideoCarousel({
  videos,
  title,
  label,
  compact = false
}: VideoCarouselProps) {
  const rtl = useLocale() === "he";
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const isDialogOpen = useBoolean();
  const [api, setApi] = useState<CarouselApi>();

  // Trackpads: Embla only drags, so translate a sideways wheel gesture into
  // one step. Vertical scrolling is left to the page.
  useEffect(() => {
    if (!api) return;
    const root = api.rootNode();
    let total = 0;
    let lockedUntil = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = performance.now();
      if (now < lockedUntil) return;
      total += event.deltaX;
      if (Math.abs(total) < WHEEL_STEP) return;
      // deltaX > 0 is a swipe toward the end of the row in either direction
      const forward = rtl ? total < 0 : total > 0;
      if (forward) api.scrollNext();
      else api.scrollPrev();
      total = 0;
      lockedUntil = now + WHEEL_LOCK_MS;
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [api, rtl]);

  const handleVideoClick = (video: VideoItem) => {
    setSelectedVideo(video);
    isDialogOpen.onTrue();
  };

  // Tabbing onto a card that is off screen brings it into view
  const onSlideFocus = (index: number) => {
    if (api && !api.slidesInView().includes(index)) api.scrollTo(index);
  };

  return (
    <>
      <div className='space-y-6'>
        {title && (
          <Typography
            variant='h4'
            as='h2'
            className='uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium
          text-center sm:text-left'
          >
            {title}
          </Typography>
        )}
        <Carousel
          setApi={setApi}
          opts={{
            align: "start",
            loop: false,
            direction: rtl ? "rtl" : "ltr"
          }}
          aria-label={title ?? label}
          className='w-full max-w-full'
        >
          <CarouselContent className='-ml-2 md:-ml-4 cursor-grab active:cursor-grabbing'>
            {videos.map((video, index) => (
              <CarouselItem
                key={video.url}
                onFocus={() => onSlideFocus(index)}
                className={cn(
                  "pl-2 md:pl-4",
                  compact
                    ? "basis-[64%] sm:basis-[40%] md:basis-[28%] lg:basis-[22%]"
                    : "basis-[85%] sm:basis-[45%] md:basis-[31%] lg:basis-[23%]"
                )}
              >
                <VideoCard
                  video={video}
                  index={index}
                  size='small'
                  showTitle
                  onClick={() => handleVideoClick(video)}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
          {/* From md: a pair under the row's end, always shown (dimmed at
            either end), so they never cover a film */}
          <div className='mt-5 hidden justify-end gap-3 md:flex'>
            <CarouselPrevious className='static translate-x-0 translate-y-0 rtl:[&_svg]:rotate-180' />
            <CarouselNext className='static translate-x-0 translate-y-0 rtl:[&_svg]:rotate-180' />
          </div>
        </Carousel>
      </div>
      <VideoDialog
        video={selectedVideo}
        open={isDialogOpen.value}
        onOpenChange={isDialogOpen.onToggle}
      />
    </>
  );
}
