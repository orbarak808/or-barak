import type { Sentence } from "@/lib/stories/types";

/** A sentence's text with its `**` emphasis ranges marked */
export function SentenceText({ sentence }: { sentence: Sentence }) {
  const { text, emphasis } = sentence;
  if (!emphasis?.length) return text;

  const parts: React.ReactNode[] = [];
  let at = 0;
  emphasis.forEach(([start, end], i) => {
    if (start > at) parts.push(text.slice(at, start));
    parts.push(
      <em key={i} className='story-em not-italic'>
        {text.slice(start, end)}
      </em>
    );
    at = end;
  });
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}
