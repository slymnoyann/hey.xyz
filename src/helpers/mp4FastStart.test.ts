import { describe, expect, it } from "vitest";
import { moveMp4IndexToFront } from "./mp4FastStart";

const box = (type: string, ...parts: number[][]): number[] => {
  const body = parts.flat();
  const size = body.length + 8;

  return [
    0,
    0,
    size >> 8,
    size & 0xff,
    ...[...type].map((character) => character.charCodeAt(0)),
    ...body
  ];
};

const FTYP = box("ftyp", [1, 2, 3, 4]);
const MDAT = box("mdat", [9, 8, 7, 6]);
const PICTURE_AT = FTYP.length + 8;
const moov = (at: number) =>
  box(
    "moov",
    box(
      "trak",
      box(
        "mdia",
        box(
          "minf",
          box("stbl", box("stco", [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, at]))
        )
      )
    )
  );
const toFile = (...parts: number[][]) =>
  new File([new Uint8Array(parts.flat())], "a.mp4", { type: "video/mp4" });
const toBytes = async (file: File) => [
  ...new Uint8Array(await file.arrayBuffer())
];

describe("moveMp4IndexToFront", () => {
  it("puts the index before the pictures and keeps pointing at them", async () => {
    const index = moov(PICTURE_AT);
    const result = await moveMp4IndexToFront(toFile(FTYP, MDAT, index));

    expect(await toBytes(result)).toEqual([
      ...FTYP,
      ...moov(PICTURE_AT + index.length),
      ...MDAT
    ]);
    expect(result.type).toBe("video/mp4");
  });

  it("leaves a file that already starts fast, or is not an MP4, alone", async () => {
    const fast = toFile(FTYP, moov(PICTURE_AT), MDAT);
    const other = toFile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    expect(await moveMp4IndexToFront(fast)).toBe(fast);
    expect(await moveMp4IndexToFront(other)).toBe(other);
  });
});
