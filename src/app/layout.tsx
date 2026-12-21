import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { MainOutsideLanding, OutsideLanding } from "@/components/outside-landing";
import { HeroVisibilityProvider } from "@/components/hero-visibility";
import { HideInWatchMode } from "@/components/story/hide-on-story";
import { SITE_URL, pageMetadata } from "@/lib/metadata";

import "./globals.css";

// Display: headings, wordmark, film titles. Only one weight exists, so
// globals.css turns off synthesized bold for it.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap"
});

// UI and body text
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap"
});

// Site-wide title, description and share card; absolute URLs (og:image)
// resolve against the production domain
export async function generateMetadata(): Promise<Metadata> {
  return { metadataBase: new URL(SITE_URL), ...(await pageMetadata()) };
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  // Set dir based on locale
  const dir = locale === "he" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${instrumentSerif.variable} ${instrumentSans.variable} dark`}
      suppressHydrationWarning
    >
      <body className='antialiased bg-[#060506] text-foreground overflow-x-clip'>
        <NextIntlClientProvider messages={messages} locale={locale}>
          {/* First focusable element on every page */}
          <a
            href='#main'
            className='sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:bg-[#060506] focus:px-4 focus:py-3 focus:text-sm focus:text-[#EDE6D8] focus:outline focus:outline-2 focus:outline-[#D4AF37]'
          >
            {(messages as Record<string, string>).skip_to_content}
          </a>
          <HeroVisibilityProvider>
            <HideInWatchMode>
              <Navbar />
            </HideInWatchMode>
            <MainOutsideLanding className='outline-none min-h-screen pt-14 sm:pt-16 overflow-x-clip max-w-full'>
              {children}
            </MainOutsideLanding>
            <OutsideLanding>
              <HideInWatchMode>
                {/* Positioned, so it paints above the story player's
                    fixed media stage on phones */}
                <Footer className='relative' />
              </HideInWatchMode>
            </OutsideLanding>
          </HeroVisibilityProvider>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
