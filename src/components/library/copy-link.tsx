"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { focusClasses } from "./styles";

/** Copies the page's address; the label confirms it for two seconds */
export function CopyLink({ className }: { className?: string }) {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      setCopied(true);
    } catch {
      // Clipboard blocked: select-and-copy fallback
      window.prompt(t("library_copy_link"), window.location.href.split("#")[0]);
    }
  };

  return (
    <button
      type='button'
      onClick={copy}
      className={cn(
        focusClasses,
        "inline-flex min-h-11 items-center text-sm text-[#9C9588] transition-colors hover:text-[#D4AF37]",
        className
      )}
    >
      <span aria-live='polite'>{copied ? t("library_link_copied") : t("library_copy_link")}</span>
    </button>
  );
}
