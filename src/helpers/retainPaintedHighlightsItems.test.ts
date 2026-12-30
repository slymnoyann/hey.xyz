import { describe, expect, it } from "vitest";
import {
  explainPaintedHighlightsDrop,
  retainPaintedHighlightsItems
} from "@/helpers/retainPaintedHighlightsItems";

describe("explainPaintedHighlightsDrop", () => {
  const present = {
    collapsed: true,
    engagement: true,
    inInput: true,
    lowSubstance: false,
    suppressed: false,
    visible: true,
    withinWindow: true
  };

  it("names the repost merge when the painted id is no longer a row", () => {
    expect(explainPaintedHighlightsDrop({ ...present, collapsed: false })).toBe(
      "collapsed-repost"
    );
  });

  it("names the engagement floor before a later suppression", () => {
    expect(
      explainPaintedHighlightsDrop({
        ...present,
        engagement: false,
        suppressed: true
      })
    ).toBe("engagement");
  });
});

describe("retainPaintedHighlightsItems", () => {
  it("keeps a painted row and appends the new one under it", () => {
    const dropped: string[] = [];
    const result = retainPaintedHighlightsItems([{ id: "a" }], [{ id: "b" }], {
      onDrop: (item) => dropped.push(item.id)
    });

    expect(result.map((item) => item.id)).toEqual(["a", "b"]);
    expect(dropped).toEqual(["a"]);
  });

  it("does not add a collapsed row that rewraps a painted post", () => {
    const result = retainPaintedHighlightsItems(
      [{ id: "a", postId: "a" }],
      [{ id: "repost-merge:a", postId: "a" }],
      { containedIds: (item) => [item.postId] }
    );

    expect(result.map((item) => item.id)).toEqual(["a"]);
  });
});
