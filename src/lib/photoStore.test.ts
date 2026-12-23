import { describe, expect, it } from "vitest";
import { MAX_PHOTO_BYTES, readJpeg } from "./photoStore";

const jpeg = (n: number) => "data:image/jpeg;base64," + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n)]).toString("base64");

describe("readJpeg", () => {
  it("reads a JPEG", () => expect("bytes" in readJpeg(jpeg(2000))).toBe(true));
  it("refuses other types, even wearing a JPEG label", () => {
    expect(readJpeg("data:image/svg+xml;base64,PHN2Zz4=")).toHaveProperty("error");
    expect(readJpeg("data:image/jpeg;base64," + Buffer.from("<script>".repeat(200)).toString("base64"))).toHaveProperty("error");
    expect(readJpeg(undefined)).toHaveProperty("error");
  });
  it("refuses a huge one", () => expect(readJpeg(jpeg(MAX_PHOTO_BYTES + 10))).toHaveProperty("error"));
});
