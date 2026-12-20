import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/** After the last sentence: what this was, what's next, and again */
export function EndCard({
  title,
  author,
  onReplay,
  className
}: {
  title: string;
  author: string;
  onReplay: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label='סוף הסיפור'
      className={cn("flex flex-col items-center justify-center gap-6 text-center", className)}
    >
      <span className='text-xs font-semibold tracking-[0.3em] text-[#C9A25A]'>סיפור קצר</span>
      <p className='story-serif text-4xl font-light text-[#FBF4E6] sm:text-5xl'>
        {title} · {author}
      </p>
      <div className='mt-4 flex flex-col items-center gap-4 sm:flex-row sm:gap-8'>
        <span
          role='link'
          aria-disabled='true'
          className='flex cursor-not-allowed items-center gap-2 text-[15px] text-[#B8AD9A]/60'
        >
          <span aria-hidden='true'>←</span> לסיפור הבא
          <span className='rounded-full border border-[#C9A25A]/40 px-2 py-0.5 text-[11px] text-[#C9A25A]'>
            בקרוב
          </span>
        </span>
        <button
          type='button'
          onClick={onReplay}
          className='flex items-center gap-2 rounded-full border border-[#EDE3D2]/25 px-5 py-2.5 text-[15px] text-[#EDE3D2] transition-colors hover:border-[#E2B86A] hover:text-[#E2B86A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B86A]'
        >
          <RotateCcw className='size-4' strokeWidth={1.5} aria-hidden='true' />
          מההתחלה
        </button>
      </div>
    </section>
  );
}
