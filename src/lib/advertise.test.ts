import { describe, expect, it } from "vitest";
import { adHref } from "./adHref";
import { checkAd, checkApplication, cleanPhone, gstinChecksumOk, looksJunk, proofProblem } from "./advertise";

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
    expect(proofProblem("fssai", ["13623011000123"])).toMatch(/14/); // text only, so it can be stored and compared
    expect(proofProblem("fssai", "123")).toMatch(/14/);
    expect(proofProblem("udyam", "udyam-ts-02-0012345")).toBeNull();
    expect(proofProblem("maps", "https://evil.example/maps")).toMatch(/Maps/);
  });
  it("only stores ads with plain text, sane money and an https link", () => {
    const ok = { headline: " First class free ", ctaLabel: " Book ", ctaHref: "https://gym.example/offer", rateCents: 500, budgetCents: 100_000 };
    expect(checkAd(ok)).toMatchObject({ problem: null, ad: { headline: "First class free", ctaLabel: "Book", ctaHref: "https://gym.example/offer" } });
    expect(checkAd({ ...ok, ctaLabel: { x: 1 }, ctaHref: "" })).toMatchObject({ problem: null, ad: { ctaLabel: "Learn more", ctaHref: "" } });
    expect(checkAd({ ...ok, ctaLabel: "x".repeat(99) }).ad.ctaLabel).toHaveLength(24);
    expect(checkAd({ ...ok, headline: ["hi"] }).problem).toMatch(/headline/);
    for (const rateCents of [NaN, Infinity, -5, "500", [500], null]) expect(checkAd({ ...ok, rateCents }).problem).toMatch(/click/);
    expect(checkAd({ ...ok, budgetCents: 1e12 }).problem).toMatch(/Budget/);
    for (const ctaHref of ["http://a.com", "javascript:alert(1)//a.com", "https://bank.com@evil.com", "https://localhost", {}]) {
      expect(checkAd({ ...ok, ctaHref }).problem).toMatch(/https/);
      expect(adHref({ ctaHref }, { name: "Gym" })).toMatch(/^https:\/\/www\.google\.com\/maps/); // old rows too
    }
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
