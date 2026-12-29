import { expect, it } from "vitest";
import { demoCodeOpens, normalizePhone } from "./phone";

it("one spelling per Indian mobile, and nothing else gets in", () => {
  for (const x of ["9000000001", "+91 90000 00001", "919000000001", "09000000001", "(+91) 90000-00001", "\u202a+91\u00a090000\u201100001\u202c"]) expect(normalizePhone(x)).toBe("9000000001");
  expect(normalizePhone("9198765432")).toBe("9198765432"); // starts 91 but is a full number
  for (const x of ["+1 900 000 0001", "+19000000001", "5000000001", "900000001", "+91 5000000001", "90000000011", "", null, {}]) expect(normalizePhone(x)).toBe("");
});

it("in production the demo code opens only seeded, non-founder accounts", () => {
  const prod = { NODE_ENV: "production", SPOT_DEMO_OTP: "1" };
  const demo = { phone: "9001000000", avatarSeed: "rahul-kumar0", roles: [] };
  expect(demoCodeOpens(demo, prod)).toBe(true);
  expect(demoCodeOpens(demo, { NODE_ENV: "production" })).toBe(false);
  expect(demoCodeOpens({ ...demo, roles: ["founder"] }, prod)).toBe(false);
  expect(demoCodeOpens({ ...demo, avatarSeed: "u9001000000mbx2k" }, prod)).toBe(false); // a real person with a 90 number
  expect(demoCodeOpens({ ...demo, phone: "9848012345" }, prod)).toBe(false);
  expect(demoCodeOpens(null, prod)).toBe(false);
  expect(demoCodeOpens(null, { NODE_ENV: "development" })).toBe(true);
});
