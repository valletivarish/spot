import { describe, expect, it } from "vitest";
import { friendsGoingLine, pairOf, statusFor } from "./friends";

describe("friendsGoingLine", () => {
  it("reads naturally for one, two and more friends", () => {
    expect(friendsGoingLine([])).toBeNull();
    expect(friendsGoingLine(["Meera"])).toBe("Meera is going");
    expect(friendsGoingLine(["Meera", "Rohit"])).toBe("Meera and Rohit are going");
    expect(friendsGoingLine(["Meera", "Rohit", "Ishita", "Arjun"])).toBe("Meera + 3 friends going");
  });
});

describe("friend status", () => {
  it("stores a pair the same way whoever asked", () => {
    expect(pairOf("b", "a")).toEqual(["a", "b"]);
  });
  it("tells sent from received", () => {
    expect(statusFor({ status: "pending", requesterId: "me" }, "me")).toBe("sent");
    expect(statusFor({ status: "pending", requesterId: "them" }, "me")).toBe("received");
    expect(statusFor({ status: "accepted", requesterId: "them" }, "me")).toBe("friends");
    expect(statusFor(null, "me")).toBe("none");
  });
});
