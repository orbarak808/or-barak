"use client";

import { useState } from "react";
import { VideoItem } from "@/lib/types/videography";
import { Typography } from "@/components/ui/typography";
import { VideoCard } from "./video-card";
import { VideoDialog } from "./video-dialog";
import { useBoolean } from "@/hooks/use-boolean";
import { Reveal } from "@/components/ui/scroll-reveal";

interface VideoGridProps {
  videos: VideoItem[];
  title: string;
}

/** Released films, all the same size, titled over the image, playable in a dialog */
export function VideoGrid({ videos, title }: VideoGridProps) {
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const isDialogOpen = useBoolean();

  const handleVideoClick = (video: VideoItem) => {
    setSelectedVideo(video);
    isDialogOpen.onTrue();
  };

  return (
    <>
      <Reveal className='text-center sm:text-left'>
        <Typography
          variant='h4'
          as='h2'
          className='uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium'
        >
          {title}
        </Typography>
      </Reveal>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3'>
        {videos.map((video, index) => (
          <VideoCard
            key={video.url}
            video={video}
            index={index}
            size='small'
            showTitle
            eager={index === 0}
            onClick={() => handleVideoClick(video)}
          />
        ))}
      </div>
      <VideoDialog
        video={selectedVideo}
        open={isDialogOpen.value}
        onOpenChange={isDialogOpen.onToggle}
      />
    </>
  );
}
