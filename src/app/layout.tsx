import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { NavDirection } from "@/components/NavDirection";
import { ImageFade } from "@/components/ImageFade";
import { SITE_URL } from "@/lib/site";
import { Motion } from "@/components/Motion";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Spot", template: "%s · Spot" },
  description: "Plans, groups and new friends around you, wherever you are in India.",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Spot" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#eef2ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <div className="grain relative z-0 mx-auto flex min-h-dvh w-full max-w-[440px] flex-col overflow-x-clip bg-bg">
          <Motion>{children}</Motion>
        </div>
        <NavDirection />
        <ImageFade />
      </body>
    </html>
  );
}
