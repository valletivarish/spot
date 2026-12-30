import { describe, expect, it } from "vitest";
import { fixProblem, networkCountry, readFix, tooFast } from "./fix";

const real = { lat: 22.71956842, lng: 75.85772581, accuracy: 18, tampered: false };
describe("is this location real", () => {
  it("accepts a normal phone, and a laptop on wifi", () => {
    expect(fixProblem(real)).toBeNull();
    expect(fixProblem({ ...real, accuracy: 900 })).toBeNull();
    expect(fixProblem({ ...real, lat: 22.7196 })).toBeNull(); // one round number happens
  });
  it("catches replaced functions, typed spots and missing accuracy", () => {
    expect(fixProblem({ ...real, tampered: true })).toBe("fake");
    expect(fixProblem({ ...real, lat: 28.6139, lng: 77.209 })).toBe("fake");
    expect(fixProblem({ ...real, accuracy: 0 })).toBe("fake");
    expect(fixProblem(readFix({ lat: 22.71956842, lng: 75.85772581 })!)).toBe("fake");
  });
  it("asks for precise location when it's only a guess", () => expect(fixProblem({ ...real, accuracy: 25000 })).toBe("coarse"));
  it("reads only real numbers", () => {
    for (const b of [null, {}, { lat: null, lng: 1 }, { lat: "22.7", lng: "75.8" }, { lat: 91.2, lng: 1 }]) expect(readFix(b)).toBeNull();
  });
  it("allows a flight, not a teleport", () => {
    const now = new Date("2026-12-30T12:00:00Z");
    const ago = (h: number) => ({ lat: 28.61391, lng: 77.20902, at: new Date(+now - h * 36e5) }); // Delhi to Indore, about 660 km
    expect(tooFast(ago(0.1), real, now)).toBe(true);
    expect(tooFast(ago(2), real, now)).toBe(false);
    expect(tooFast(null, real, now)).toBe(false);
    expect(tooFast({ lat: 22.9, lng: 75.9, at: now }, real, now)).toBe(false);
  });
  it("knows the network's country only when the host says", () => {
    expect(networkCountry(new Headers())).toBeNull();
    expect(networkCountry(new Headers({ "cf-ipcountry": "in" }))).toBe("IN");
    expect(networkCountry(new Headers({ "x-vercel-ip-country": "NL" }))).toBe("NL");
    expect(networkCountry(new Headers({ "cf-ipcountry": "XX" }))).toBeNull();
  });
});
