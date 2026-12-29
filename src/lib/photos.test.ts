import { describe, expect, it } from "vitest";
import { datingPhotoOf, datingPhotosOf, photoOf } from "./photos";

const real = { name: "Asha Rao", avatarSeed: "u9848012345mbx2k", gender: "female" };

describe("photoOf", () => {
  it("shows your own photo when there is one", () => expect(photoOf({ ...real, photoId: "abc" })).toBe("/api/photos/abc?s=1"));
  it("never gives a real person a made-up face", () => {
    expect(photoOf(real)).toMatch(/^data:image\/svg/);
    expect(decodeURIComponent(photoOf(real))).toContain(">AR<");
    expect(datingPhotosOf(real)).toEqual([]);
  });
  it("keeps portraits for demo people", () => expect(photoOf({ name: "Tarun", avatarSeed: "tarun", gender: "male" })).toMatch(/^\/img\/people\/m/));
  it("doesn't use the Friends photo in Dating", () => expect(datingPhotoOf({ ...real, photoId: "abc" })).not.toContain("abc"));
  it("can't be used to inject markup through a name", () => expect(decodeURIComponent(photoOf({ ...real, name: "<b> \"x" }))).not.toContain("><<"));
  it("copes with nobody", () => expect(decodeURIComponent(photoOf(null))).toContain(">?<"));
});
