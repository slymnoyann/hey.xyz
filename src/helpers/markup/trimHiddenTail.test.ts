import { describe, expect, it } from "vitest";
import {
  type MarkupBlockNode,
  parseLightMarkup
} from "@/helpers/markup/parseLightMarkup";
import { trimHiddenTail } from "@/helpers/markup/trimHiddenTail";

const CARD = "https://decrypt.co/a";
const trim = (content: string): MarkupBlockNode[] =>
  trimHiddenTail(parseLightMarkup(content), (label) =>
    label.includes("decrypt")
  );

describe("trimHiddenTail", () => {
  it("takes the blank line before the link with it", () => {
    expect(trim(`Crypto in 2026.\n\n${CARD}`)).toEqual(
      parseLightMarkup("Crypto in 2026.")
    );
  });

  it("takes the line break inside one paragraph with it", () => {
    expect(trim(`Crypto in 2026.\n${CARD}`)).toEqual(
      parseLightMarkup("Crypto in 2026.")
    );
  });

  it("keeps the blank lines between shown paragraphs", () => {
    expect(trim(`One\n\nTwo\n\n${CARD}`)).toEqual(
      parseLightMarkup("One\n\nTwo")
    );
  });

  it("leaves a post that is nothing but the link without a line", () => {
    expect(trim(CARD)).toEqual([]);
  });

  it("does not touch a text whose link is shown or stands elsewhere", () => {
    for (const content of [
      "Just text\n\nand more",
      "See https://example.com/x",
      `${CARD}\n\nA comment on it`
    ]) {
      expect(trim(content)).toEqual(parseLightMarkup(content));
    }
  });
});
