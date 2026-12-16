// Client-safe neighborhood data (no DB). Used by onboarding, create, scout.
export interface Neighborhood {
  id: string;
  name: string;
  city: string;
  center: [number, number]; // [lng, lat]
}

/** Spot is built for Hyderabad. New accounts start here until their location says otherwise. */
export const HOME_CITY = "Hyderabad";

export const NEIGHBORHOODS: Neighborhood[] = [
  { id: "gachibowli", name: "Gachibowli", city: "Hyderabad", center: [78.3489, 17.4401] },
  { id: "madhapur", name: "Madhapur", city: "Hyderabad", center: [78.3915, 17.4483] },
  { id: "hitech-city", name: "Hitech City", city: "Hyderabad", center: [78.3756, 17.4453] },
  { id: "kondapur", name: "Kondapur", city: "Hyderabad", center: [78.3618, 17.4615] },
  { id: "jubilee-hills", name: "Jubilee Hills", city: "Hyderabad", center: [78.4072, 17.4316] },
  { id: "banjara-hills", name: "Banjara Hills", city: "Hyderabad", center: [78.4376, 17.4156] },
  { id: "kukatpally", name: "Kukatpally", city: "Hyderabad", center: [78.4011, 17.4849] },
  { id: "begumpet", name: "Begumpet", city: "Hyderabad", center: [78.4672, 17.4447] },
  { id: "secunderabad", name: "Secunderabad", city: "Hyderabad", center: [78.4983, 17.4399] },
  { id: "khairatabad", name: "Khairatabad", city: "Hyderabad", center: [78.4636, 17.4126] },
  { id: "charminar", name: "Charminar", city: "Hyderabad", center: [78.4747, 17.3616] },
];

export function neighborhoodByName(name?: string): Neighborhood | undefined {
  return NEIGHBORHOODS.find((n) => n.name === name);
}

export function pointFor(name?: string) {
  const n = neighborhoodByName(name) ?? NEIGHBORHOODS[0];
  return { type: "Point" as const, coordinates: n.center };
}
