import { describe, expect, it } from "vitest";
import { Regex } from "@/data/regex";

const tags = (text: string) =>
  [...text.matchAll(new RegExp(Regex.hashtag.source, Regex.hashtag.flags))].map(
    (match) => match[1]
  );

describe("hashtag linkify", () => {
  it("links tags written in any script as one tag", () => {
    expect(tags("İyi #akşamlar #arkadaşlar · #шифр #えきみた #hmstr")).toEqual([
      "akşamlar",
      "arkadaşlar",
      "шифр",
      "えきみた",
      "hmstr"
    ]);
  });

  it("still skips group addresses and URL fragments", () => {
    expect(
      tags(`#0x${"a".repeat(40)} https://example.com/#section anlatıyor.#tag`)
    ).toEqual(["tag"]);
  });
});
