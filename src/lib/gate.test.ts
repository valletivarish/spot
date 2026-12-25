import { describe, expect, it } from "vitest";
import { gateOf, type ChatRequest } from "./gate";

const r = (x: Partial<ChatRequest> = {}): ChatRequest => ({ from: "a", status: "pending", at: new Date(0), ...x });
describe("message requests", () => {
  it("leaves older chats, accepted ones and connected people open", () => {
    expect(gateOf(undefined, "a", false)).toBe("open");
    expect(gateOf(r({ status: "accepted" }), "a", false)).toBe("open");
    expect(gateOf(r({ status: "declined" }), "a", true)).toBe("open");
  });
  it("gives a stranger one message, then a wait", () => {
    expect(gateOf(r(), "a", false)).toBe("new");
    expect(gateOf(r({ used: true }), "a", false)).toBe("sent");
    expect(gateOf(r({ used: true }), "b", false)).toBe("asked");
  });
  it("never tells the sender they were declined", () => {
    expect(gateOf(r({ used: true, status: "declined" }), "a", false)).toBe("sent");
  });
});
