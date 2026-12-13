// Live rooms with the same name in different neighbourhoods are one idea ("Newcomers"),
// so lists show them once: the busiest instance, the total here, and where they are.
export type Room = { id: string; title: string; topic: string; neighborhood: string; live: number; faces?: string[] };
export type RoomGroup = Room & { places: string[] };

export function groupRooms(rooms: Room[]): RoomGroup[] {
  const by = new Map<string, Room[]>();
  for (const r of rooms) {
    const k = r.title.trim().toLowerCase();
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  return [...by.values()]
    .map((list) => {
      const [top] = [...list].sort((a, b) => b.live - a.live);
      return {
        ...top,
        live: top.live, // the room you land in, so the tile and the room agree
        faces: list.flatMap((r) => r.faces ?? []).slice(0, 6),
        places: list.sort((a, b) => b.live - a.live).map((r) => r.neighborhood).filter(Boolean),
      };
    })
    .sort((a, b) => b.live - a.live);
}

/** "HSR Layout", "HSR Layout and Hitech City", "HSR Layout, Hitech City and 2 more" */
export function placesLabel(places: string[]): string {
  if (places.length <= 1) return places[0] ?? "";
  if (places.length === 2) return `${places[0]} and ${places[1]}`;
  return `${places[0]}, ${places[1]} and ${places.length - 2} more`;
}
