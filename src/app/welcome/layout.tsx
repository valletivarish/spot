import type { Metadata } from "next";

const title = "Spot: find your people in your city";
const description = "Join badminton games, chai plans, treks and groups near you. Spot works by where you are, in any city or town in India.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/welcome" },
  openGraph: { title, description, url: "/welcome", siteName: "Spot", locale: "en_IN", type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Spot: find your people in your city" }] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
