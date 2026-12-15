import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { NavDirection } from "@/components/NavDirection";
import { ImageFade } from "@/components/ImageFade";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz", "SOFT"],
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Spot",
  description: "Two sides of your city. Meet people, or meet someone.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Spot" },
};

export const viewport: Viewport = {
  themeColor: "#120d0c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh bg-bg">
        <div className="grain relative z-0 mx-auto flex min-h-dvh w-full max-w-[440px] flex-col overflow-x-clip bg-bg">
          {children}
        </div>
        <NavDirection />
        <ImageFade />
      </body>
    </html>
  );
}
