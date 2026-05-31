import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import Script from "next/script";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const sans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Spot — Plans, not posts.",
  description:
    "Find your people nearby. Discover real-world activities, join weekend games, build local communities. Show up. Be a regular.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Spot" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#14110e" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 1,
};

const themeInit = `(function(){try{var t=localStorage.getItem('spot-theme');if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="spot-theme" strategy="beforeInteractive">
          {themeInit}
        </Script>
      </head>
      <body className="min-h-dvh">
        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-paper shadow-[0_0_60px_rgba(26,23,20,0.06)]">
          {children}
        </div>
      </body>
    </html>
  );
}
