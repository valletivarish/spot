import { describe, expect, it } from "vitest";
import { callHint, callState, fmtCall, isSignal } from "./calls";

describe("calls unlock", () => {
  it("needs both people to have talked", () => {
    expect(callState(3, 3).unlocked).toBe(true);
    expect(callState(5, 2).unlocked).toBe(false);
    expect(callState(3, 3, true).unlocked).toBe(false); // a closed chat never rings
  });
  it("says what's left", () => {
    expect(callHint(callState(0, 0), "Meera")).toBe("Calls unlock after you and Meera have each sent 3 messages");
    expect(callHint(callState(2, 4), "Meera")).toBe("Send 1 more message to unlock calls");
    expect(callHint(callState(4, 1), "Meera")).toBe("Calls unlock once Meera has sent 2 more messages");
    expect(callHint(callState(3, 3), "Meera")).toBe("");
  });
});

it("knows its signals", () => {
  expect(isSignal("offer")).toBe(true);
  expect(isSignal("hack")).toBe(false);
});
it("formats call length", () => {
  expect(fmtCall(42)).toBe("42 sec");
  expect(fmtCall(250)).toBe("4 min");
});
