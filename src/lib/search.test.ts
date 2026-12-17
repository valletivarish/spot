import { describe, expect, it } from "vitest";
import { categoriesFor, escapeRegex } from "./search";

const CATS = [
  { id: "box-cricket", label: "Box Cricket" },
  { id: "board-games", label: "Board Games" },
  { id: "running", label: "Running" },
];

describe("categoriesFor", () => {
  it("finds activities by part of their name", () => {
    expect(categoriesFor("cricket", CATS)).toEqual(["box-cricket"]);
    expect(categoriesFor("BOARD", CATS)).toEqual(["board-games"]);
  });
  it("ignores very short queries so 'ru' doesn't match everything", () => {
    expect(categoriesFor("ru", CATS)).toEqual([]);
  });
});

describe("escapeRegex", () => {
  it("treats typed symbols as plain text", () => {
    const rx = new RegExp(escapeRegex("c++ (meetup)"), "i");
    expect(rx.test("C++ (Meetup) at T-Hub")).toBe(true);
    expect(rx.test("cc meetup")).toBe(false);
  });
});
