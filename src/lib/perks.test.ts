import { describe, expect, it } from "vitest";
import { perkCode, perkNear, type Perk } from "./perks";

const perk = (id: string, lat: number, lng: number): Perk => ({
  id, title: id, deal: "", business: { id: "b", name: "B", verified: true }, neighborhood: "", lat, lng, photo: "", km: null, left: null, validTo: "",
});

describe("perkNear", () => {
  const lake = { lat: 17.4258, lng: 78.3897 }; // Durgam Cheruvu
  it("picks the closest perk within walking distance", () => {
    const p = perkNear([perk("far", 17.44, 78.35), perk("close", 17.4262, 78.3905), perk("closer", 17.4259, 78.3899)], lake);
    expect(p?.id).toBe("closer");
    expect(p!.m).toBeLessThan(100);
  });
  it("says nothing when every perk is more than 1.5 km away", () => {
    expect(perkNear([perk("far", 17.44, 78.35)], lake)).toBeNull();
    expect(perkNear([perk("x", 17.4262, 78.3905)], null)).toBeNull();
  });
});

describe("perkCode", () => {
  it("is 6 easy-to-read characters", () => {
    const c = perkCode();
    expect(c).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
