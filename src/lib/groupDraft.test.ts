import { describe, expect, it } from "vitest";
import { parseGroup } from "./groupDraft";

const CATS = ["box-cricket", "running"];
const AREAS = ["Kondapur", "Gachibowli"];
const ok = { name: "  Kondapur   Box Cricket ", category: "box-cricket", neighborhood: "Kondapur", recurringDays: ["sat", "xyz", "mon"], recurringTime: "07:00" };

describe("parseGroup", () => {
  it("cleans a good draft", () => {
    const { draft, problem } = parseGroup(ok, CATS, AREAS);
    expect(problem).toBeNull();
    expect(draft.name).toBe("Kondapur Box Cricket");
    expect(draft.recurringDays).toEqual(["mon", "sat"]);
  });
  it("needs a name, a known activity and a known area", () => {
    expect(parseGroup({ ...ok, name: "x" }, CATS, AREAS).problem).toMatch(/name/);
    expect(parseGroup({ ...ok, category: "poker" }, CATS, AREAS).problem).toMatch(/what the group/);
    expect(parseGroup({ ...ok, neighborhood: "Mars" }, CATS, AREAS).problem).toMatch(/where/);
  });
  it("any area is fine in a city with no list", () => {
    expect(parseGroup({ ...ok, neighborhood: "Vijay Nagar" }, CATS, []).problem).toBeNull();
  });
  it("refuses links, days without a time, and women-only from a man", () => {
    expect(parseGroup({ ...ok, description: "join www.spam.io" }, CATS, AREAS).problem).toMatch(/Links/);
    expect(parseGroup({ ...ok, recurringTime: "7am" }, CATS, AREAS).problem).toMatch(/time/);
    expect(parseGroup({ ...ok, womenOnly: true }, CATS, AREAS, "male").problem).toMatch(/women/);
    expect(parseGroup({ ...ok, womenOnly: true }, CATS, AREAS, "female").problem).toBeNull();
  });
});
