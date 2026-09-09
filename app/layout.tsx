import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ThemeScript } from "@/components/layout/ThemeScript";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { AnalyticsScript } from "@/components/layout/AnalyticsScript";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { CompareTrayProvider } from "@/components/providers/CompareTrayProvider";
import { CompareTray } from "@/components/pricing/CompareTray";
import { siteConfig } from "@/lib/seo/config";
import { websiteJsonLd, organizationJsonLd } from "@/lib/seo/structured-data";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  description: siteConfig.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
        {/* Feed autodiscovery, so a reader can subscribe from any page. */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="AI Budget — product and pricing changes"
          href="/feed.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <CurrencyProvider>
          <CompareTrayProvider>
            <SiteChrome
              navbar={<Navbar />}
              footer={<Footer />}
              palette={
                <>
                  <CommandPalette />
                  <CompareTray />
                </>
              }
            >
              {children}
            </SiteChrome>
          </CompareTrayProvider>
        </CurrencyProvider>
        <AnalyticsScript />
      </body>
    </html>
  );
}
