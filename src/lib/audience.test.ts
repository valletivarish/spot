import { describe, expect, it } from "vitest";
import { cleanAudience } from "./audience";
import { audienceLabel } from "./audienceText";

describe("audience", () => {
  it("keeps only known values", () => {
    expect(cleanAudience({ who: "aliens", kinds: ["student", "x"], fields: ["tech", { $ne: 1 }] })).toEqual({ who: "everyone", kinds: ["student"], fields: ["tech"] });
    expect(cleanAudience(undefined)).toEqual({ who: "everyone", kinds: [], fields: [] });
  });
  it("a private account can't post to everyone", () => {
    expect(cleanAudience({ who: "everyone" }, true).who).toBe("followers");
    expect(cleanAudience({ who: "friends" }, true).who).toBe("friends");
  });
  it("reads well", () => {
    expect(audienceLabel(undefined)).toBeNull();
    expect(audienceLabel({ who: "friends" })).toBe("Friends only");
    expect(audienceLabel({ kinds: ["student"], fields: ["tech"] })).toBe("Students in tech");
    expect(audienceLabel({ who: "followers", fields: ["tech", "design"] })).toBe("People in tech or design, friends and followers");
  });
});
