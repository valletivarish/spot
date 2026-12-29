"use client";

import { nearestNeighborhood } from "./geo";

export type Located = { lat: number; lng: number; neighborhood: string; city: string };

/**
 * Asks the browser where you are, names the neighbourhood, and saves it to your profile.
 * Rejects with a message to show when location is off, denied or times out.
 */
export function locateMe(): Promise<Located> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("This browser can't share your location"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lng } = pos.coords;
          const g = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`)
            .then((r) => r.json())
            .catch(() => ({}));
          // the map's name for the area, else the closest neighbourhood we know; never a placeholder
          const neighborhood = g.neighborhood || nearestNeighborhood({ lat, lng })?.name || "";
          const city = g.city || "";
          const r = await fetch("/api/me/location", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ lat, lng, city, neighborhood }),
          });
          if (!r.ok) {
            const e = await r.json().catch(() => ({}));
            throw new Error(typeof e?.error === "string" && e.error.length < 120 ? e.error : "Couldn't save your location. Try again.");
          }
          // the server names launch cities from the coordinates ("Bangalore" comes back as Bengaluru)
          const saved = await r.json().catch(() => ({}));
          resolve({ lat, lng, neighborhood: saved.neighborhood || neighborhood, city: saved.city || city });
        } catch (e) {
          reject(e instanceof Error && e.message ? e : new Error("Couldn't save your location. Try again."));
        }
      },
      (e) => reject(new Error(e.code === e.PERMISSION_DENIED ? "Location is blocked. Allow it in your browser settings." : "Couldn't find you. Try again.")),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  });
}
