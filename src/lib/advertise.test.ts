import { describe, expect, it } from "vitest";
import { checkApplication, cleanPhone, gstinChecksumOk, looksJunk, proofProblem } from "./advertise";

const now = new Date("2026-12-23T10:00:00Z");
const started = new Date(now.getTime() - 120_000);
const good = {
  reach: "nearby", name: "Boundary Box Cricket Arena", kind: "turf", area: "Kondapur",
  address: "Plot 12, Botanical Garden Rd, Kondapur", contactName: "Ravi Kumar", phone: "+91 98480 12345",
  proofKind: "maps", proof: "https://maps.app.goo.gl/AbC123xyz", agree: true, website: "",
};

describe("advertise checks", () => {
  it("accepts a real application", () => {
    const r = checkApplication(good, { startedAt: started, now, areas: ["Kondapur"] });
    expect(r.problem).toBeNull();
    expect(r.app.phone).toBe("9848012345");
  });
  it("stops bots and rushed or stale forms", () => {
    expect(checkApplication({ ...good, website: "x" }, { startedAt: started, now }).problem).toMatch(/wrong/);
    expect(checkApplication(good, { startedAt: new Date(now.getTime() - 10_000), now }).problem).toMatch(/moment/);
    expect(checkApplication(good, { startedAt: null, now }).problem).toMatch(/expired/);
    expect(checkApplication(good, { startedAt: new Date(now.getTime() - 7 * 3600e3), now }).problem).toMatch(/expired/);
  });
  it("stops joke names, bad phones and missing agreement", () => {
    expect(checkApplication({ ...good, name: "asdfgh" }, { startedAt: started, now }).problem).toMatch(/real name/);
    expect(checkApplication({ ...good, phone: "12345" }, { startedAt: started, now }).problem).toMatch(/mobile/);
    expect(checkApplication({ ...good, agree: false }, { startedAt: started, now }).problem).toMatch(/agree/);
    expect(checkApplication({ ...good, area: "Mars" }, { startedAt: started, now, areas: ["Kondapur"] }).problem).toMatch(/area/);
  });
  it("checks proof numbers", () => {
    expect(gstinChecksumOk("27AAPFU0939F1ZV")).toBe(true); // a well-known valid sample
    expect(proofProblem("gstin", "27AAPFU0939F1ZV")).toBeNull();
    expect(proofProblem("gstin", "27AAPFU0939F1ZA")).toMatch(/GSTIN/);
    expect(proofProblem("fssai", "13623011000123")).toBeNull();
    expect(proofProblem("fssai", "123")).toMatch(/14/);
    expect(proofProblem("udyam", "udyam-ts-02-0012345")).toBeNull();
    expect(proofProblem("maps", "https://evil.example/maps")).toMatch(/Maps/);
  });
  it("helpers", () => {
    expect(cleanPhone("09848012345")).toBe("9848012345");
    expect(cleanPhone("5848012345")).toBeNull();
    expect(looksJunk("Chutneys")).toBe(false);
    expect(looksJunk("aaaaaa")).toBe(true);
    expect(looksJunk("Gym")).toBe(false);
    expect(looksJunk("Contest Arena")).toBe(false);
  });
});
