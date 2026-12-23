import { describe, expect, it } from "vitest";
import { cleanAnswer, clueFor, makeTables, pairKey, phaseAt, questionFor, roundAt, type Guest } from "./table";

const ist = (s: string) => new Date(`${s}+05:30`);
const none = { apart: new Set<string>(), met: new Set<string>() };
const guest = (id: string, x: Partial<Guest> = {}): Guest => ({ id, interests: ["cafe"], gender: "male", pref: "any", at: { lat: 17.44, lng: 78.35 }, age: 27, ...x });
const many = (n: number, f: (i: number) => Partial<Guest> = () => ({})) => Array.from({ length: n }, (_, i) => guest(`g${String(i).padStart(2, "0")}`, f(i)));

describe("the week", () => {
  it("runs to Indian time whatever the server's clock", () => {
    const r = roundAt(ist("2026-12-23T12:00:00"));
    expect(r.key).toBe("2026-12-26");
    expect(r.startsAt).toEqual(ist("2026-12-26T17:00:00"));
    expect(r.closesAt).toEqual(ist("2026-12-25T20:00:00"));
    expect(r.revealAt).toEqual(ist("2026-12-26T10:00:00"));
  });
  it("moves through its phases, then on to next week", () => {
    const at = (s: string) => phaseAt(roundAt(ist(s)), ist(s));
    expect(at("2026-12-25T19:59:00")).toBe("open");
    expect(at("2026-12-25T20:00:00")).toBe("drawn");
    expect(at("2026-12-26T10:00:00")).toBe("revealed");
    expect(at("2026-12-26T18:59:00")).toBe("revealed");
    expect(roundAt(ist("2026-12-26T19:00:00")).key).toBe("2027-01-02");
    expect(roundAt(ist("2026-12-27T00:30:00")).key).toBe("2027-01-02"); // still Saturday in UTC
  });
  it("asks something new each week", () => expect(questionFor("2026-12-26")).not.toBe(questionFor("2027-01-02")));
});

describe("makeTables", () => {
  it("seats everyone in tables of 3 to 6, for any turnout", () => {
    for (let n = 3; n <= 40; n++) {
      const { tables, left } = makeTables(many(n), none, "s");
      expect(left).toEqual([]);
      expect(tables.every((t) => t.ids.length >= 3 && t.ids.length <= 6)).toBe(true);
      expect(new Set(tables.flatMap((t) => t.ids)).size).toBe(n);
    }
  });
  it("says so when there are too few", () => expect(makeTables(many(2), none, "s")).toEqual({ tables: [], left: ["g00", "g01"] }));
  it("is repeatable", () => expect(makeTables(many(17), none, "x")).toEqual(makeTables(many(17), none, "x")));
  it("never seats people who blocked each other together, even with one table", () => {
    const apart = new Set([pairKey("g00", "g01")]);
    for (const n of [4, 6, 12]) for (const t of makeTables(many(n), { ...none, apart }, "s").tables) expect(t.ids.includes("g00") && t.ids.includes("g01")).toBe(false);
    expect(makeTables(many(3), { ...none, apart }, "s").tables).toEqual([]);
  });
  it("keeps the promise to women who asked for company, or for women only", () => {
    const g = many(18, (i) => (i < 3 ? { gender: "female", pref: "women" } : i < 7 ? { gender: "female", pref: "company" } : {}));
    const by = new Map(g.map((x) => [x.id, x]));
    for (const t of makeTables(g, none, "s").tables) {
      const women = t.ids.filter((id) => by.get(id)!.gender === "female");
      if (t.womenOnly) expect(women).toHaveLength(t.ids.length);
      else if (women.some((id) => by.get(id)!.pref === "company")) expect(women.length).toBeGreaterThan(1);
      if (t.ids.some((id) => by.get(id)!.pref === "women")) expect(t.womenOnly).toBe(true);
    }
    // the only woman, who wanted another: not seated, and the rest still are
    const one = makeTables(many(5, (i) => (i ? {} : { gender: "female", pref: "company" })), none, "s");
    expect(one.left).toEqual(["g00"]);
    expect(one.tables[0].ids).toHaveLength(4);
  });
  it("groups people by what they like, and prefers new faces", () => {
    const g = many(12, (i) => ({ interests: [i % 2 ? "running" : "gaming"] }));
    for (const t of makeTables(g, none, "s").tables) expect(new Set(t.ids.map((id) => Number(id.slice(1)) % 2)).size).toBe(1);
    const met = new Set([pairKey("g00", "g01")]);
    expect(makeTables(many(12), { ...none, met }, "s").tables.some((t) => t.ids.includes("g00") && t.ids.includes("g01"))).toBe(false);
  });
});

describe("staying a secret", () => {
  it("refuses links, handles and phone numbers", () => {
    for (const bad of ["", "find me @asha", "see asha.com", "call 98480 12345"]) expect(cleanAnswer(bad).problem).toBeTruthy();
    expect(cleanAnswer("  Potato belongs in   biryani. ")).toEqual({ answer: "Potato belongs in biryani.", problem: null });
  });
  it("hints without naming", () => {
    expect(clueFor({ interests: ["a", "b"], newHere: true }, ["b"], (x) => x.toUpperCase(), "Hyderabad")).toBe("Also into B, new in Hyderabad");
    expect(clueFor({ interests: [], newHere: false }, [], (x) => x, "Hyderabad")).toBe("Full of surprises");
  });
});
