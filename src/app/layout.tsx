import type { Metadata, Viewport } from "next";
import { Geist_Mono, Space_Grotesk, Inter } from "next/font/google";
import { MusicPlayerShell } from "@/components/music/MusicPlayerShell";
import { MusicShortcuts } from "@/components/music/MusicShortcuts";
import { HiddenPageNavigator } from "@/components/navigation/HiddenPageNavigator";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const BASE_URL = "https://example.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Stream Support — Donate to the Stream",
    template: "%s | Stream Support",
  },
  description:
    "Support this stream. Choose your amount, pay securely with Stripe, and leave your Twitch, Kick, or Discord so you can be shouted out.",
  keywords: [
    "stream support",
    "donate",
    "stream donation",
    "twitch donation",
    "kick donation",
    "support streamer",
    "stream support",
  ],
  authors: [{ name: "Stream Support" }],
  creator: "Stream Support",
  publisher: "Stream Support",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Stream Support",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Stream Support",
    title: "Stream Support — Donate to the Stream",
    description:
      "Support this stream. Choose your amount, pay securely, and leave your mark.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stream Support — Donate to the Stream",
    description:
      "Support this stream. Choose your amount, pay securely, and leave your mark.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: BASE_URL,
  },
  category: "entertainment",
};

export const viewport: Viewport = {
  themeColor: "#0d0905",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Stream Support",
    url: BASE_URL,
    description:
      "Support this stream. Choose your amount, pay securely with Stripe, and leave your mark.",
    publisher: {
      "@type": "Organization",
      name: "Stream Support",
    },
    potentialAction: {
      "@type": "DonateAction",
      target: BASE_URL,
      name: "Donate to Stream Support",
    },
  };

  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MusicShortcuts />
        <HiddenPageNavigator />
        <MusicPlayerShell />
        {children}
      </body>
    </html>
  );
}
