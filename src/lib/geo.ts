// Client-safe neighborhood data (no DB). Used by onboarding, create, scout.
export interface Neighborhood {
  id: string;
  name: string;
  city: string;
  center: [number, number]; // [lng, lat]
}

export const NEIGHBORHOODS: Neighborhood[] = [
  { id: "hsr", name: "HSR Layout", city: "Bengaluru", center: [77.6446, 12.9116] },
  { id: "koramangala", name: "Koramangala", city: "Bengaluru", center: [77.6309, 12.9352] },
  { id: "indiranagar", name: "Indiranagar", city: "Bengaluru", center: [77.6408, 12.9719] },
  { id: "bellandur", name: "Bellandur", city: "Bengaluru", center: [77.6762, 12.9259] },
  { id: "whitefield", name: "Whitefield", city: "Bengaluru", center: [77.7499, 12.9698] },
  { id: "jayanagar", name: "Jayanagar", city: "Bengaluru", center: [77.5833, 12.9250] },
];

export function neighborhoodByName(name?: string): Neighborhood | undefined {
  return NEIGHBORHOODS.find((n) => n.name === name);
}

export function pointFor(name?: string) {
  const n = neighborhoodByName(name) ?? NEIGHBORHOODS[0];
  return { type: "Point" as const, coordinates: n.center };
}
