import { Fragment } from "react";
import Image from "next/image";
import type { Sentence } from "@/lib/stories/types";
import type { BodyBlock, PieceLang } from "@/lib/library/types";
import { padNumber } from "./styles";

/** Runs of Latin words ("Light", "R A") inside right-to-left text */
const LATIN_RUN = /([A-Za-z]+(?:[ '’.-]+[A-Za-z]+)*)/g;

/**
 * Isolates Latin runs in a Hebrew piece, so their neighbours (a prefix
 * letter, a full stop, a closing quote) keep their place in the line
 */
function isolateLatin(value: string, key: string, rtl: boolean): React.ReactNode[] {
  if (!rtl || !/[A-Za-z]/.test(value)) return [value];
  return value.split(LATIN_RUN).map((part, i) =>
    i % 2 === 1 ? (
      <span key={`${key}-l${i}`} dir='ltr' className='lib-ltr'>
        {part}
      </span>
    ) : (
      part
    )
  );
}

const literal = (value: string) => value.replace(/\uE000/g, "*");

/** `**strong**` ranges from the parser, then `*emphasis*` inside each piece */
function inline(sentence: Sentence, rtl: boolean): React.ReactNode[] {
  const { text, emphasis = [] } = sentence;
  const parts: React.ReactNode[] = [];
  let at = 0;
  // `\*` is a literal asterisk: it never opens or closes emphasis
  const plain = (value: string, key: string) =>
    value
      .replace(/\\\*/g, "\uE000")
      .split(/(\*[^*\s][^*]*\*)/g)
      .flatMap((part, i) =>
        /^\*[^*\s][^*]*\*$/.test(part) ? (
          <em key={`${key}-${i}`}>{isolateLatin(literal(part.slice(1, -1)), `${key}-${i}`, rtl)}</em>
        ) : (
          isolateLatin(literal(part), `${key}-${i}`, rtl)
        )
      );
  emphasis.forEach(([start, end], i) => {
    if (start > at) parts.push(...plain(text.slice(at, start), `p${i}`));
    parts.push(<strong key={`s${i}`}>{plain(text.slice(start, end), `sp${i}`)}</strong>);
    at = end;
  });
  if (at < text.length) parts.push(...plain(text.slice(at), "end"));
  return parts;
}

export type RenderSentence = (sentence: Sentence, index: number, content: React.ReactNode[]) => React.ReactNode;

const plainSentence: RenderSentence = (sentence, _index, content) => <span key={sentence.id}>{content}</span>;

type Paragraph = {
  key: string;
  letter: boolean;
  dialogue: boolean;
  items: { sentence: Sentence; index: number }[];
};

function paragraphs(sentences: Sentence[], firstIndex: number, dialogue: Set<number>): Paragraph[] {
  const list: Paragraph[] = [];
  sentences.forEach((sentence, i) => {
    const last = list[list.length - 1];
    const item = { sentence, index: firstIndex + i };
    if (last && sentences[i - 1].paragraph === sentence.paragraph) last.items.push(item);
    else
      list.push({
        key: sentence.id,
        letter: sentence.style === "letter",
        dialogue: dialogue.has(sentence.paragraph),
        items: [item]
      });
  });
  return list;
}

/**
 * A piece's body: scene headings, paragraphs (dialogue set apart), quoted
 * blocks, section breaks and images, in one column. `renderSentence` lets
 * the narrated page wrap each sentence; the plain page leaves them as text.
 */
export function BodyBlocks({
  blocks,
  lang,
  renderSentence = plainSentence
}: {
  blocks: BodyBlock[];
  lang: PieceLang;
  renderSentence?: RenderSentence;
}) {
  const rtl = lang === "he";
  let index = 0;
  let leadDone = false;

  return blocks.map((block) => {
    if (block.type === "scene") {
      // Like a screenplay slug: number, heading, a hairline to the far edge
      return (
        <h2 key={block.key} id={block.id} className='lib-scene'>
          <span className='lib-scene-number'>{padNumber(block.number)}</span>
          <span className='lib-scene-title'>{block.title}</span>
          <span aria-hidden='true' className='lib-scene-rule' />
        </h2>
      );
    }
    if (block.type === "break") {
      return (
        <div key={block.key} aria-hidden='true' className='flex justify-center py-14 sm:py-20'>
          <span className='h-px w-10 bg-[#D4AF37]/60' />
        </div>
      );
    }
    if (block.type === "image") {
      return (
        <figure key={block.key} className='my-12 sm:my-14'>
          {block.width && block.height ? (
            <Image
              src={block.src}
              alt={block.alt}
              width={block.width}
              height={block.height}
              sizes='(max-width: 708px) 100vw, 660px'
              className='h-auto w-full'
            />
          ) : (
            // Size unknown (a remote image): a fixed frame, so nothing jumps
            <div className='relative aspect-[3/2] w-full'>
              <Image
                src={block.src}
                alt={block.alt}
                fill
                sizes='(max-width: 708px) 100vw, 660px'
                className='object-contain'
              />
            </div>
          )}
          {block.alt && <figcaption className='mt-3 text-[14px] text-[#9C9588]'>{block.alt}</figcaption>}
        </figure>
      );
    }

    const first = index;
    index += block.sentences.length;
    const groups = paragraphs(block.sentences, first, new Set(block.dialogue));
    const out: React.ReactNode[] = [];
    let quote: React.ReactNode[] = [];

    const renderParagraph = (p: Paragraph, lead: boolean) => (
      <p
        key={p.key}
        className={[lead && "lib-lead", p.dialogue && "lib-dialogue"].filter(Boolean).join(" ") || undefined}
      >
        {p.items.map(({ sentence, index: i }, n) => (
          <span key={sentence.id}>
            {renderSentence(sentence, i, inline(sentence, rtl))}
            {sentence.lineBreakAfter ? <br /> : n < p.items.length - 1 ? " " : null}
          </span>
        ))}
      </p>
    );
    const flushQuote = () => {
      if (!quote.length) return;
      out.push(<blockquote key={`q-${out.length}`}>{quote}</blockquote>);
      quote = [];
    };

    groups.forEach((p) => {
      if (p.letter) {
        quote.push(renderParagraph(p, false));
        return;
      }
      flushQuote();
      out.push(renderParagraph(p, !leadDone));
      leadDone = true;
    });
    flushQuote();
    // A fragment, so paragraph spacing (p + p) runs on across text blocks
    return <Fragment key={block.key}>{out}</Fragment>;
  });
}
