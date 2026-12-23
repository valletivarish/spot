import { describe, expect, it } from "vitest";
import { matchAd, rankAds, targetProblem } from "./adTargeting";

const gachibowli = { lat: 17.4401, lng: 78.3489 };
const madhapur = { lat: 17.4483, lng: 78.3915 }; // ~4.6 km away
const charminar = { lat: 17.3616, lng: 78.4747 }; // ~15 km away
const me = { city: "Hyderabad", location: gachibowli, interests: ["box-cricket", "cafe"] };

describe("matchAd", () => {
  it("nearby ads reach only people inside the radius", () => {
    const cafe = { id: "c", reach: "nearby" as const, city: "Hyderabad", location: madhapur, radiusKm: 5 };
    expect(matchAd(cafe, me)?.reason).toMatch(/^Near you · 4\.\d km$/);
    expect(matchAd({ ...cafe, radiusKm: 2 }, me)).toBeNull();
    expect(matchAd({ ...cafe, location: charminar, radiusKm: 10 }, me)).toBeNull();
    expect(matchAd(cafe, { ...me, location: null })).toBeNull();
  });
  it("interest ads reach only people into it, or on a screen about it", () => {
    const turf = { id: "t", reach: "interest" as const, interests: ["box-cricket"] };
    expect(matchAd(turf, me, () => "Box Cricket")?.reason).toBe("Because you're into Box Cricket");
    expect(matchAd(turf, { ...me, interests: ["yoga"] })).toBeNull();
    // not into it, but looking at a box-cricket group: show it, and rank it top
    const onGroup = matchAd(turf, { ...me, interests: [], context: "box-cricket" })!;
    expect(onGroup.score).toBe(100);
  });
  it("everyone ads reach everyone, city-limited when the business chose a city", () => {
    const brand = { id: "b", reach: "everyone" as const };
    expect(matchAd(brand, me)?.reason).toBe("Sponsored");
    expect(matchAd({ ...brand, city: "Mumbai" }, me)).toBeNull();
    expect(matchAd({ ...brand, city: "Hyderabad" }, me)?.reason).toBe("Popular in Hyderabad");
    expect(matchAd({ ...brand, city: "Hyderabad" }, { ...me, city: undefined })).toBeNull();
  });
  it("old ads without a reach behave as everyone", () => {
    expect(matchAd({ id: "o", city: "Hyderabad" }, me)?.reach).toBe("everyone");
  });
  it("an ad you hid stays hidden", () => {
    expect(matchAd({ id: "x", reach: "everyone" }, { ...me, hidden: ["x"] })).toBeNull();
  });
});

describe("rankAds", () => {
  const ads = [
    { id: "brand", reach: "everyone" as const },
    { id: "turf", reach: "interest" as const, interests: ["box-cricket"] },
    { id: "cafe", reach: "nearby" as const, location: madhapur, radiusKm: 5 },
    { id: "yoga", reach: "interest" as const, interests: ["yoga"] },
  ];
  it("orders nearby, then interest, then everyone; drops what doesn't fit", () => {
    expect(rankAds(ads, me, 5, 1).map((x) => x.ad.id)).toEqual(["cafe", "turf", "brand"]);
  });
  it("puts the screen's own topic first", () => {
    expect(rankAds(ads, { ...me, context: "yoga" }, 1, 1)[0].ad.id).toBe("yoga");
  });
  it("respects the limit", () => {
    expect(rankAds(ads, me, 1, 7)).toHaveLength(1);
  });
});

it("targetProblem checks each reach", () => {
  const cats = ["box-cricket", "cafe"];
  expect(targetProblem({ reach: "nearby", radiusKm: 5, hasLocation: true }, cats)).toBeNull();
  expect(targetProblem({ reach: "nearby", radiusKm: 5, hasLocation: false }, cats)).toMatch(/location/);
  expect(targetProblem({ reach: "nearby", radiusKm: 7, hasLocation: true }, cats)).toMatch(/2, 5 or 10/);
  expect(targetProblem({ reach: "interest", interests: ["box-cricket"], hasLocation: false }, cats)).toBeNull();
  expect(targetProblem({ reach: "interest", interests: [], hasLocation: false }, cats)).toMatch(/at least one/);
  expect(targetProblem({ reach: "interest", interests: ["darts"], hasLocation: false }, cats)).toMatch(/from the list/);
  expect(targetProblem({ reach: "everyone", hasLocation: false }, cats)).toBeNull();
  expect(targetProblem({ reach: "billboard", hasLocation: false }, cats)).toMatch(/who should see/);
});
