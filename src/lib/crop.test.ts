import { describe, expect, it } from "vitest";
import { clampView, cropRect } from "./crop";

const img = { w: 1000, h: 2000 };
const frame = { w: 200, h: 200 };

describe("photo crop", () => {
  it("starts in the middle", () => expect(cropRect(img, frame, { zoom: 1, x: 0, y: 0 })).toEqual({ x: 0, y: 500, w: 1000, h: 1000 }));
  it("dragging down shows the top, and stops at the edge", () => {
    expect(cropRect(img, frame, { zoom: 1, x: 0, y: 100 }).y).toBe(0);
    expect(clampView(img, frame, { zoom: 1, x: 50, y: 999 })).toEqual({ zoom: 1, x: 0, y: 100 });
  });
  it("zoom takes a smaller piece and is limited", () => {
    expect(cropRect(img, frame, { zoom: 2, x: 0, y: 0 }).w).toBe(500);
    expect(clampView(img, frame, { zoom: 99, x: 0, y: 0 }).zoom).toBe(4);
  });
});
