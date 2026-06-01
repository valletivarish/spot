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
  // Hyderabad
  { id: "gachibowli", name: "Gachibowli", city: "Hyderabad", center: [78.3489, 17.4401] },
  { id: "madhapur", name: "Madhapur", city: "Hyderabad", center: [78.3915, 17.4483] },
  { id: "hitech-city", name: "Hitech City", city: "Hyderabad", center: [78.3756, 17.4453] },
  { id: "kondapur", name: "Kondapur", city: "Hyderabad", center: [78.3618, 17.4615] },
  { id: "jubilee-hills", name: "Jubilee Hills", city: "Hyderabad", center: [78.4072, 17.4316] },
  { id: "banjara-hills", name: "Banjara Hills", city: "Hyderabad", center: [78.4376, 17.4156] },
];

export function neighborhoodByName(name?: string): Neighborhood | undefined {
  return NEIGHBORHOODS.find((n) => n.name === name);
}

export function pointFor(name?: string) {
  const n = neighborhoodByName(name) ?? NEIGHBORHOODS[0];
  return { type: "Point" as const, coordinates: n.center };
}
