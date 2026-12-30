import { describe, expect, it } from "vitest";
import { cleanTalk, dayIST, filmyLines, questionFor, smileFor } from "./adda";
import { CINEMAS, FILMS, cinemaFor, cleanFilms, sharedFilms } from "./films";

describe("the daily question", () => {
  const start = dayIST(new Date("2026-12-01T00:00:00Z"));
  it("has four different answers for every cinema, every day of a year", () => {
    for (const { id } of CINEMAS)
      for (let i = 0; i < 366; i++) {
        const q = questionFor(start + i, id);
        expect(new Set(q.options).size, `${id} ${i} ${q.options}`).toBe(4);
        expect(q.options.every(Boolean) && q.text && q.plan.title).toBeTruthy();
      }
  });
  it("turns at midnight in India, not in London", () => {
    expect(dayIST(new Date("2026-12-30T18:29:59Z"))).toBe(dayIST(new Date("2026-12-30T00:00:00Z")));
    expect(dayIST(new Date("2026-12-30T18:30:00Z"))).toBe(dayIST(new Date("2026-12-30T00:00:00Z")) + 1);
  });
  it("is cricket on Sunday and films on Friday, the same one for everyone", () => {
    const sun = dayIST(new Date("2027-01-03T06:00:00Z")), fri = dayIST(new Date("2027-01-01T06:00:00Z"));
    expect(questionFor(sun, "telugu").tag).toBe("Cricket");
    expect(questionFor(fri, "tamil").tag).toBe("Friday films");
    expect(questionFor(sun, "telugu").id).toBe(questionFor(sun, "bengali").id);
  });
  it("asks each cinema about its own films", () => {
    const tue = dayIST(new Date("2027-01-05T06:00:00Z"));
    const q = questionFor(tue, "telugu");
    expect(q.id).not.toBe(questionFor(tue, "hindi").id);
    expect(q.options.every((o) => FILMS.telugu.some((f) => f.title === o))).toBe(true);
  });
  it("always has a smile", () => {
    for (let i = 0; i < 60; i++) for (const c of CINEMAS) expect(smileFor(start + i, c.id).length).toBeGreaterThan(10);
  });
});

describe("whose films", () => {
  it("goes by choice, then language, then place", () => {
    expect(cinemaFor({ state: "Telangana" })).toBe("telugu");
    expect(cinemaFor({ state: "Telangana", languages: ["English", "Hindi"] })).toBe("hindi");
    expect(cinemaFor({ state: "Telangana", languages: ["Hindi", "Telugu"] })).toBe("telugu");
    expect(cinemaFor({ state: "Telangana", languages: ["Telugu"], cinema: "tamil" })).toBe("tamil");
    expect(cinemaFor({ city: "Mumbai", state: "Maharashtra" })).toBe("hindi");
    expect(cinemaFor({ city: "Mumbai", state: "Maharashtra", languages: ["Marathi"] })).toBe("marathi");
    expect(cinemaFor({ cinema: "nonsense", state: "Bihar" })).toBe("hindi");
  });
  it("lists each film once per cinema", () => {
    for (const l of Object.values(FILMS)) expect(new Set(l.map((f) => f.title)).size).toBe(l.length);
  });
  it("keeps five, trimmed, no repeats, and finds what two people share", () => {
    expect(cleanFilms(["  Anand ", "anand", 7, "", "...", "B", "C", "D", "E", "F"])).toEqual(["Anand", "B", "C", "D", "E"]);
    expect(cleanFilms("Anand")).toEqual([]);
    expect(sharedFilms(["K.G.F: Chapter 1", "Om"], ["kgf chapter 1"])).toEqual(["K.G.F: Chapter 1"]);
    expect(sharedFilms(["बाहुबली"], ["बाहुबली"])).toEqual(["बाहुबली"]);
    expect(sharedFilms(undefined, ["Om"])).toEqual([]);
  });
});

it("talk keeps only what it knows", () => {
  expect(cleanTalk({ kind: "film", about: " Sholay ", verdict: "yes", spoiler: true, x: 1 })).toEqual({ kind: "film", about: "Sholay", verdict: "yes", spoiler: true });
  expect(cleanTalk({ kind: "sport", about: "Local final", verdict: "skip" })).toEqual({ kind: "sport", about: "Local final" });
  expect(cleanTalk({ kind: "politics", about: "x y" })).toBeNull();
  expect(cleanTalk({ kind: "film", about: " " })).toBeNull();
  expect(cleanTalk(null)).toBeNull();
});

it("a new match gets three different filmy lines, the same ones each time", () => {
  for (const id of ["a", "b", "6a242810b357cd3cfbf801b6"]) {
    expect(new Set(filmyLines(id)).size).toBe(3);
    expect(filmyLines(id)).toEqual(filmyLines(id));
  }
});

describe("what to do about it", () => {
  it("follows from the question: playing leads to a game, watching to a match", () => {
    const seen = new Map(Array.from({ length: 400 }, (_, i) => questionFor(20800 + i, "telugu")).map((q) => [q.text, q.plan]));
    expect(seen.get("Your colony starts a team. You are?")?.category).toBe("box-cricket");
    expect(seen.get("Which lane cricket rule did you grow up with?")?.category).toBe("box-cricket");
    expect(seen.get("Best way to watch a big match?")?.title).toBe("Watch the match together");
    expect(seen.get("New film this weekend. What's your plan?")?.category).toBe("movie");
    for (const p of seen.values()) expect(p.cta).toMatch(/^Plan /);
  });
});
