import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

// Figtree was the closest match to the reference crops (tested against
// Outfit and Plus Jakarta Sans; see design/SPEC.md). Variable font, so all
// weights ship; italic is needed for the "Cinema POV" wordmark.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Cinema POV — Choose with confidence",
    template: "%s · Cinema POV",
  },
  description:
    "Explore Hyderabad cinema auditoriums from the seat. Compare sightlines, screen scale, and viewing angles before you choose.",
  applicationName: "Cinema POV",
  keywords: [
    "cinema seat view",
    "Hyderabad cinemas",
    "auditorium seat map",
    "cinema POV",
    "seat preview",
  ],
  authors: [{ name: "Cinema POV" }],
  openGraph: {
    title: "Cinema POV — Know your view",
    description:
      "A seat-view simulator for Hyderabad cinema auditoriums. Compare the frame, not just the seat.",
    type: "website",
    locale: "en_IN",
    siteName: "Cinema POV",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cinema POV — Know your view",
    description:
      "A seat-view simulator for Hyderabad cinema auditoriums.",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#030405",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-IN"
      suppressHydrationWarning
      className={`${figtree.variable} h-full antialiased`}
    >
      <head>
        <meta name="darkreader-lock" />
      </head>
      <body className="min-h-full" suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
