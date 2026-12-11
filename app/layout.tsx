import type { Metadata, Viewport } from "next";
import { Gochi_Hand, Nunito } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { profile } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Rounded, friendly body font that sits well next to the doodle font.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

// The hand-drawn font for the name, headings, nav, and buttons.
const gochi = Gochi_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-doodle",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: profile.name,
  description: profile.description,
  openGraph: {
    type: "website",
    title: profile.name,
    description: "CS at Columbia. Projects in computer vision, real-time collaboration, and music.",
    siteName: profile.name,
  },
  twitter: { card: "summary_large_image", title: profile.name },
};

export const viewport: Viewport = {
  themeColor: "#5fa3a0",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  affiliation: { "@type": "CollegeOrUniversity", name: "Columbia University" },
  sameAs: [profile.github, profile.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The clock adds a data-sky attribute to <html> after load.
    <html lang="en" className={`${nunito.variable} ${gochi.variable}`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
