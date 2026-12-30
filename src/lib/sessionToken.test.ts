import { afterEach, describe, expect, it, vi } from "vitest";
import { SESSION_DAYS, isLocated, makeLocated, makeSession, readSession } from "./sessionToken";

const ID = "6a1d9074b5f1f0c166316043";
const now = Date.UTC(2026, 11, 29);
afterEach(() => vi.unstubAllEnvs());

it("reads back who signed in, until it expires", () => {
  const c = makeSession(ID, 2, now);
  expect(readSession(c, now)).toEqual({ id: ID, version: 2 });
  expect(readSession(c, now + (SESSION_DAYS * 86400 - 1) * 1000)).not.toBeNull();
  expect(readSession(c, now + SESSION_DAYS * 86400 * 1000)).toBeNull();
});

it("refuses anything not signed by us", () => {
  const [id, exp, v, sig] = makeSession(ID, 0, now).split(".");
  for (const bad of [undefined, "", ID, `${ID}.${sig}`, `${id}.${Number(exp) + 1}.${v}.${sig}`, `${id}.${exp}.1.${sig}`, `6a1d9074b5f1f0c166316045.${exp}.${v}.${sig}`, `${id}.${exp}.${v}.${"A".repeat(43)}`])
    expect(readSession(bad, now)).toBeNull();
});

it("won't run in production without a long secret", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SESSION_SECRET", "too-short");
  expect(() => readSession(undefined)).toThrow(/SESSION_SECRET/);
  expect(() => makeSession(ID, 0)).toThrow(/SESSION_SECRET/);
  vi.stubEnv("SESSION_SECRET", "x".repeat(32));
  expect(readSession(makeSession(ID, 0))?.id).toBe(ID);
});

describe("proof of location", () => {
  const A = "a".repeat(24), B = "b".repeat(24), T = 1_800_000_000_000;
  it("works for that person, for that long", () => {
    const c = makeLocated(A, 120, T);
    expect(isLocated(c, A, T + 60_000)).toBe(true);
    expect(isLocated(c, B, T)).toBe(false);
    expect(isLocated(c, A, T + 121 * 60_000)).toBe(false);
    expect(isLocated(c.replace(/\.\d+\./, ".9999999999."), A, T)).toBe(false);
  });
  it("a session is not a location, or the other way round", () => {
    expect(isLocated(makeSession(A, 0, T), A, T)).toBe(false);
    expect(readSession(makeLocated(A, 120, T), T)).toBeNull();
  });
  it("nothing passes for nothing", () => { for (const v of [undefined, "", "1"]) expect(isLocated(v, A, T)).toBe(false); });
});
