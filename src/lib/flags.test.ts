import { describe, it, expect } from "vitest";
import { resolveFlag, defaultFlagMap, FLAG_DEFS } from "./flags";
import { DEFAULT_CATEGORIES, CONFIG_SCHEMAS, DEFAULTS } from "./config";

describe("resolveFlag — hierarchical precedence", () => {
  const base = { key: "spots", defaultEnabled: true };

  it("uses defaultEnabled when no rules match", () => {
    expect(resolveFlag({ ...base, rules: [] }, {})).toBe(true);
    expect(resolveFlag({ key: "ads.promotedSpots", defaultEnabled: false, rules: [] }, {})).toBe(false);
  });

  it("a global rule overrides the default", () => {
    expect(resolveFlag({ key: "x", defaultEnabled: false, rules: [{ scope: "global", enabled: true }] }, {})).toBe(true);
  });

  it("more specific scope wins (user > city)", () => {
    const flag = {
      key: "x", defaultEnabled: false,
      rules: [
        { scope: "city" as const, value: "Bengaluru", enabled: true },
        { scope: "user" as const, value: "u1", enabled: false },
      ],
    };
    expect(resolveFlag(flag, { userId: "u1", city: "Bengaluru" })).toBe(false); // user rule wins
    expect(resolveFlag(flag, { userId: "u2", city: "Bengaluru" })).toBe(true); // falls to city
  });

  it("neighborhood beats city", () => {
    const flag = {
      key: "x", defaultEnabled: false,
      rules: [
        { scope: "city" as const, value: "Bengaluru", enabled: false },
        { scope: "neighborhood" as const, value: "HSR Layout", enabled: true },
      ],
    };
    expect(resolveFlag(flag, { city: "Bengaluru", neighborhood: "HSR Layout" })).toBe(true);
  });

  it("cohort targeting works", () => {
    const flag = { key: "x", defaultEnabled: false, rules: [{ scope: "cohort" as const, value: "beta", enabled: true }] };
    expect(resolveFlag(flag, { cohorts: ["beta"] })).toBe(true);
    expect(resolveFlag(flag, { cohorts: ["other"] })).toBe(false);
  });

  it("percentage rollout is deterministic per user and respects bounds", () => {
    const flag = { key: "roll", defaultEnabled: false, rules: [{ scope: "global" as const, enabled: true, percentage: 50 }] };
    const a = resolveFlag(flag, { userId: "alice" });
    const b = resolveFlag(flag, { userId: "alice" });
    expect(a).toBe(b); // stable
    expect(resolveFlag({ ...flag, rules: [{ scope: "global", enabled: true, percentage: 0 }] }, { userId: "alice" })).toBe(false);
    expect(resolveFlag({ ...flag, rules: [{ scope: "global", enabled: true, percentage: 100 }] }, { userId: "alice" })).toBe(true);
  });
});

describe("flag defaults match the §15.3 table", () => {
  it("wedge + social + safety default ON", () => {
    const m = defaultFlagMap();
    for (const k of ["spots", "spots.recurrence", "groups", "feed", "chats", "safety.report", "safety.womenOnly"]) {
      expect(m[k], k).toBe(true);
    }
  });
  it("decluttered social surfaces (vibes/recaps/scout) default OFF", () => {
    const m = defaultFlagMap();
    for (const k of ["vibes", "recaps", "scout"]) {
      expect(m[k], k).toBe(false);
    }
  });
  it("marketing + monetization + verticals default OFF", () => {
    const m = defaultFlagMap();
    for (const k of ["biz.profiles", "ads.promotedSpots", "pay.enabled", "vertical.classes", "ai.recommendations"]) {
      expect(m[k], k).toBe(false);
    }
  });
  it("has no virtual-currency flag (no coins anywhere)", () => {
    expect(FLAG_DEFS.some((f) => /coin|currency|wallet/i.test(f.key + f.label))).toBe(false);
  });
});

describe("config control plane", () => {
  it("ships a broad category set (no narrowing)", () => {
    expect(DEFAULT_CATEGORIES.length).toBeGreaterThanOrEqual(20);
    expect(DEFAULT_CATEGORIES.map((c) => c.id)).toContain("box-cricket");
    expect(DEFAULT_CATEGORIES.map((c) => c.id)).toContain("badminton");
  });
  it("default config validates against its Zod schema (founder edits are checked the same way)", () => {
    expect(CONFIG_SCHEMAS.categories.safeParse(DEFAULTS.categories).success).toBe(true);
    expect(CONFIG_SCHEMAS.skillLevels.safeParse(DEFAULTS.skillLevels).success).toBe(true);
  });
  it("rejects an invalid category edit (missing required field)", () => {
    const bad = [{ id: "x", label: "X" }]; // missing emoji/color/etc.
    expect(CONFIG_SCHEMAS.categories.safeParse(bad).success).toBe(false);
  });
});
