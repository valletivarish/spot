import { describe, expect, it } from "vitest";
import { datingStatus, joinProblem } from "./datingAccess";

describe("datingStatus", () => {
  it("is new until someone joins", () => {
    expect(datingStatus({})).toBe("new");
    expect(datingStatus({ datingOff: false })).toBe("new"); // turning a switch never puts you in Dating
    expect(datingStatus({ datingJoinedAt: new Date() })).toBe("on");
    expect(datingStatus({ datingJoinedAt: new Date(), datingOff: true })).toBe("paused");
  });
});

describe("joinProblem", () => {
  const ok = { age: 26, gender: "female", seeking: "men", pledges: ["kind", "public", "no"] };
  it("lets an adult who agreed to the promise in", () => expect(joinProblem(ok)).toBeNull());
  it("keeps under-18s out", () => expect(joinProblem({ ...ok, age: 17 })).toMatch(/18/));
  it("needs every promise", () => expect(joinProblem({ ...ok, pledges: ["kind", "public"] })).toMatch(/promise/));
  it("needs who they are and who they'd like to meet", () => {
    expect(joinProblem({ ...ok, gender: "unspecified" })).toMatch(/identify/);
    expect(joinProblem({ ...ok, seeking: "" })).toMatch(/meet/);
  });
});
