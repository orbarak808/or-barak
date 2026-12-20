import Link from "next/link";
import { BookOpen, Headphones, Play } from "lucide-react";
import type { StoryData } from "@/lib/stories/types";

const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת".split("");

// Fixed pseudo-random scatter (the same on server and client): x and y in %,
// size in px, opacity
const SCATTER = LETTERS.map((letter, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  // Rounded, so the server's and the browser's serialisation agree
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    letter,
    x: round(3 + r(1) * 40),
    y: round(6 + r(2) * 86),
    size: 20 + Math.round(r(3) * 54),
    opacity: round(0.05 + r(4) * 0.09),
    rotate: Math.round((r(5) - 0.5) * 24)
  };
});

const buttonBase =
  "inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B86A]";

export function TitleCard({
  story,
  onListen,
  onWatch,
  onRead
}: {
  story: StoryData;
  onListen: () => void;
  onWatch: () => void;
  onRead: () => void;
}) {
  const { meta } = story;
  return (
    <section className='relative isolate flex min-h-svh items-center overflow-hidden bg-[#0C0907]'>
      <div aria-hidden='true' className='story-lamp absolute inset-0 -z-10' />
      {/* The 22 letters, faint, on the (physical) left: the side the text
          moves towards */}
      <div aria-hidden='true' className='absolute inset-0 -z-10'>
        {SCATTER.map(({ letter, x, y, size, opacity, rotate }) => (
          <span
            key={letter}
            className='story-serif absolute text-[#EDE3D2] select-none'
            style={{
              left: `${x}%`,
              top: `${y}%`,
              fontSize: size,
              opacity,
              transform: `rotate(${rotate}deg)`
            }}
          >
            {letter}
          </span>
        ))}
      </div>

      <Link
        href='/'
        className='absolute top-[4.75rem] end-5 text-[13px] text-[#B8AD9A] transition-colors hover:text-[#E2B86A] focus-visible:outline-2 focus-visible:outline-[#E2B86A] sm:top-24 sm:end-8'
      >
        {meta.author}
      </Link>

      <div className='w-full px-6 py-24 sm:px-12 lg:ps-[12vw]'>
        <h1 className='story-serif text-[clamp(5.5rem,19vw,13.5rem)] leading-[0.95] font-light text-[#FBF4E6]'>
          {meta.title}
        </h1>
        {meta.subtitle && (
          <p className='story-serif mt-6 max-w-xl text-[clamp(1.15rem,2.4vw,1.6rem)] leading-[1.6] font-light text-[#EDE3D2]/85'>
            {meta.subtitle}
          </p>
        )}

        <div className='mt-12 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center'>
          <button
            type='button'
            onClick={onListen}
            className={`${buttonBase} bg-[#E2B86A] text-[#0C0907] hover:bg-[#EDC889]`}
          >
            <Headphones className='size-[18px]' strokeWidth={1.75} aria-hidden='true' />
            האזנה · בקריינות {meta.narrator ?? meta.author}
          </button>
          <button
            type='button'
            onClick={onWatch}
            className={`${buttonBase} border border-[#EDE3D2]/25 text-[#EDE3D2] hover:border-[#E2B86A]/70 hover:text-[#E2B86A]`}
          >
            <Play className='size-4' strokeWidth={1.75} aria-hidden='true' />
            צפייה
          </button>
          <button
            type='button'
            onClick={onRead}
            className={`${buttonBase} border border-[#EDE3D2]/25 text-[#EDE3D2] hover:border-[#E2B86A]/70 hover:text-[#E2B86A]`}
          >
            <BookOpen className='size-[18px]' strokeWidth={1.75} aria-hidden='true' />
            קריאה
          </button>
        </div>

        <p className='mt-6 text-[13px] text-[#B8AD9A]'>
          קריאה כ־<bdi>{meta.readMinutes}</bdi> דקות · האזנה כ־<bdi>{meta.listenMinutes}</bdi> דקות
        </p>
      </div>
    </section>
  );
}
