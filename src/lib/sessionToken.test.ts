import { afterEach, expect, it, vi } from "vitest";
import { SESSION_DAYS, makeSession, readSession } from "./sessionToken";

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
