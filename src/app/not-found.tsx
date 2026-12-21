import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SectionHeading, textLinkClasses } from "@/components/home/section-heading";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <div className='mx-auto flex min-h-[70vh] w-full max-w-[660px] flex-col items-center justify-center px-6 py-24 text-center'>
      <SectionHeading as='h1' align='center' eyebrow='404' title={t("not_found_title")} />
      <p className='mt-6 text-[17px] leading-[1.7] text-[#B5AD9F]'>{t("not_found_text")}</p>
      <Link href='/' className={`${textLinkClasses} mt-10`}>
        {t("not_found_home")}
      </Link>
    </div>
  );
}
