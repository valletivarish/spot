import { describe, expect, it } from "vitest";
import { planLink, shareText, whatsappHref } from "./share";

describe("sharing a plan", () => {
  it("links to the public page", () => {
    expect(planLink("https://spot.app", "abc")).toBe("https://spot.app/p/abc");
  });
  it("writes a short invite", () => {
    expect(shareText({ title: "KBR Park Tempo Run", when: "Sat 6 am", where: "KBR Park" }, "https://x/p/1")).toBe(
      "Join me at KBR Park Tempo Run, Sat 6 am at KBR Park. https://x/p/1",
    );
    expect(shareText({ title: "Book club", when: "Sun 7 pm", where: "" }, "u")).toBe("Join me at Book club, Sun 7 pm. u");
  });
  it("puts the whole message in the WhatsApp link", () => {
    expect(whatsappHref("a & b?")).toBe("https://wa.me/?text=a%20%26%20b%3F");
  });
});
