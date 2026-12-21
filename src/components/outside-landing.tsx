"use client";

import { usePathname } from "next/navigation";

/**
 * Renders its children on every route except the landing page. The landing
 * page renders its own copy of the footer inside the shared sky, so the page
 * ends in the sky instead of on a separately filled band.
 */
export function OutsideLanding({ children }: { children: React.ReactNode }) {
  return usePathname() === "/" ? null : children;
}

/**
 * The page's <main> landmark, except on the landing page: there the page
 * draws its own <main> inside the shared sky, so its footer can sit after
 * it (a footer inside <main> loses its contentinfo landmark).
 */
export function MainOutsideLanding({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return usePathname() === "/" ? (
    <div className={className}>{children}</div>
  ) : (
    <main id='main' tabIndex={-1} className={className}>
      {children}
    </main>
  );
}
