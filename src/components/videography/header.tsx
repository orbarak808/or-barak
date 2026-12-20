import { getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/home/section-heading";

const VideographyHeader = async () => {
  const t = await getTranslations();

  return (
    <SectionHeading
      as='h1'
      eyebrow={t("films_eyebrow")}
      title={t("films_earlier_work")}
    />
  );
};

export default VideographyHeader;
