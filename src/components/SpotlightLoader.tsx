"use client";

import dynamic from "next/dynamic";
import type { Landmark } from "@/lib/geo";

// the 3D tour pulls in maplibre, so it loads after the page shell
const CitySpotlight = dynamic(() => import("./CitySpotlight").then((m) => m.CitySpotlight), {
  ssr: false,
  loading: () => <div role="status" aria-label="Loading the tour" className="h-dvh w-full bg-hero" />,
});

export function SpotlightLoader({ landmarks }: { landmarks: Landmark[] }) {
  return <CitySpotlight landmarks={landmarks} />;
}
