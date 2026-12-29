import type { Metadata } from "next";

const title = "Advertise on Spot: reach people making plans near you";
const description = "Put your cafe, turf, gym or shop in front of people deciding where to go this week in your part of the city. You pay when someone taps.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/advertise" },
  openGraph: { title, description, url: "/advertise", siteName: "Spot", locale: "en_IN", type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Spot: find your people in your city" }] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
