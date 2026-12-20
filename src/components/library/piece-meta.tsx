import { Headphones } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import type { PieceSummary } from "@/lib/library/types";
import { draftBadgeClasses, labelClasses, metaClasses, pieceLangProps } from "./styles";

/** Date · place, the small "Listen" mark, and a Draft badge in development */
export async function PieceMeta({ piece, className }: { piece: PieceSummary; className?: string }) {
  const t = await getTranslations();
  const details = [piece.date, piece.place].filter(Boolean).join(" · ");
  if (!details && !piece.hasNarration && piece.published) return null;
  return (
    <span className={cn("flex flex-wrap items-center gap-x-4 gap-y-1", className)}>
      {details && (
        <span {...pieceLangProps(piece.lang)} className={metaClasses}>
          {details}
        </span>
      )}
      {piece.hasNarration && (
        <span className={cn(labelClasses, "inline-flex items-center gap-1.5 text-[10px] text-[#D4AF37]")}>
          <Headphones className='size-3' strokeWidth={1.75} aria-hidden='true' />
          {t("library_listen")}
        </span>
      )}
      {!piece.published && <span className={draftBadgeClasses}>{t("library_draft")}</span>}
    </span>
  );
}
