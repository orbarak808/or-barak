import { getLocale, getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/home/section-heading";
import { OR_CONSTANTS } from "@/lib/constants/or.constants";
import { LEGAL_UPDATED, type LegalDocument } from "@/lib/content/legal";
import { getEmailLink } from "@/lib/utils/links.utils";

/** A paragraph with {email} turned into the contact link */
function withEmail(text: string) {
  const parts = text.split("{email}");
  return parts.flatMap((part, index) =>
    index === 0
      ? [part]
      : [
          <a
            key={index}
            href={getEmailLink(OR_CONSTANTS.EMAIL)}
            className='text-[#EDE6D8] underline decoration-[#D4AF37] underline-offset-4 hover:text-[#D4AF37]'
          >
            {OR_CONSTANTS.EMAIL}
          </a>,
          part
        ]
  );
}

/**
 * The privacy notice and accessibility statement: one quiet reading column,
 * in the visitor's language (Hebrew right to left).
 */
export async function LegalPage({ documents }: { documents: Record<"en" | "he", LegalDocument> }) {
  const locale = await getLocale();
  const t = await getTranslations();
  const lang = locale === "he" ? "he" : "en";
  const doc = documents[lang];
  const updated = new Intl.DateTimeFormat(lang === "he" ? "he-IL" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(LEGAL_UPDATED));

  return (
    <article
      lang={lang}
      dir={lang === "he" ? "rtl" : "ltr"}
      className='mx-auto w-full max-w-[660px] px-6 pb-24 pt-16 sm:pt-24'
    >
      <SectionHeading as='h1' eyebrow={t("legal_eyebrow")} title={doc.title} />
      <p className='mt-8 text-[18px] leading-[1.7] text-[#D9D1C3]'>{doc.intro}</p>

      {doc.sections.map((section) => (
        <section key={section.heading} className='mt-12'>
          <h2 className='font-serif text-[28px] leading-tight text-[#EDE6D8]'>{section.heading}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index} className='mt-4 text-[16px] leading-[1.75] text-[#B5AD9F] sm:text-[17px]'>
              {withEmail(paragraph)}
            </p>
          ))}
          {section.list && (
            <ul className='mt-4 list-disc space-y-2 ps-5 text-[16px] leading-[1.7] text-[#B5AD9F] marker:text-[#D4AF37] sm:text-[17px]'>
              {section.list.map((item) => (
                <li key={item}>{withEmail(item)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <p className='mt-16 border-t border-[#EDE6D8]/10 pt-6 text-[14px] text-[#A39B8D]'>
        {t("legal_updated", { date: updated })}
      </p>
    </article>
  );
}
