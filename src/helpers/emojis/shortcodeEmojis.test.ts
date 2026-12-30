import { describe, expect, it } from "vitest";
import {
  type EmojiShortcodeRow,
  parseShortcodeEmojis
} from "@/helpers/emojis/shortcodeEmojis";

describe("shortcodeEmojis", () => {
  it("maps compact rows to Emoji records", () => {
    const rows: EmojiShortcodeRow[] = [
      ["😀", "grinning face", ["grinning", "grinning_face"]]
    ];

    expect(parseShortcodeEmojis(rows)).toEqual([
      {
        aliases: ["grinning", "grinning_face"],
        category: "",
        description: "grinning face",
        emoji: "😀",
        tags: []
      }
    ]);
  });

  it("defaults a missing description to the emoji char", () => {
    expect(parseShortcodeEmojis([["🔥"]])[0]?.description).toBe("🔥");
  });

  it("drops malformed rows instead of throwing", () => {
    const rows = [
      null,
      42,
      ["ok"],
      { emoji: "x" },
      ["😀", "x", "not-an-array"]
    ];

    expect(parseShortcodeEmojis(rows)).toEqual([
      {
        aliases: [],
        category: "",
        description: "ok",
        emoji: "ok",
        tags: []
      },
      {
        aliases: [],
        category: "",
        description: "x",
        emoji: "😀",
        tags: []
      }
    ]);
  });

  it("returns an empty list for a non-array payload", () => {
    expect(parseShortcodeEmojis({ rows: [] })).toEqual([]);
    expect(parseShortcodeEmojis(undefined)).toEqual([]);
  });
});
