import { createEditor } from "prosekit/core";
import type { Node } from "prosekit/pm/model";
import { describe, expect, it } from "vitest";
import { defineEditorExtension } from "@/helpers/prosekit/extension";
import { markdownFromHTML } from "@/helpers/prosekit/markdown";
import { collectTopicTagRanges } from "@/helpers/prosekit/topicTag";

const { schema } = createEditor({ extension: defineEditorExtension() }).state;

const docFromParagraphs = (paragraphs: string[], docSchema = schema): Node => {
  return docSchema.node("doc", null, [
    ...paragraphs.map((paragraph) =>
      docSchema.node(
        "paragraph",
        null,
        paragraph ? [docSchema.text(paragraph)] : null
      )
    )
  ]);
};

describe("collectTopicTagRanges", () => {
  it("collects a cashtag with the offsets the mark rules use", () => {
    const doc = docFromParagraphs(["$AAPL"]);

    expect(collectTopicTagRanges(doc)).toEqual([
      { attrs: { kind: "cashtag" }, from: 1, to: 6 }
    ]);
  });

  it("collects hashtags and cashtags in the same paragraph", () => {
    const doc = docFromParagraphs(["$AAPL and #robot"]);

    expect(collectTopicTagRanges(doc)).toEqual([
      { attrs: { kind: "cashtag" }, from: 1, to: 6 },
      { attrs: { kind: "hashtag" }, from: 11, to: 17 }
    ]);
  });

  it("keeps restored drafts highlighted across every paragraph", () => {
    const doc = docFromParagraphs(["buy $NFLXc", "", "$TSLAc is up"]);

    expect(collectTopicTagRanges(doc)).toEqual([
      { attrs: { kind: "cashtag" }, from: 5, to: 11 },
      { attrs: { kind: "cashtag" }, from: 15, to: 21 }
    ]);
  });

  it("ignores amounts and mid-word dollars", () => {
    const doc = docFromParagraphs(["cost$NFLX and $100"]);

    expect(collectTopicTagRanges(doc)).toEqual([]);
  });

  it("returns nothing for an empty document", () => {
    expect(collectTopicTagRanges(docFromParagraphs([""]))).toEqual([]);
  });
});

const topicTagMarks = (doc: Node): unknown[] => {
  const marks: unknown[] = [];

  doc.descendants((node) => {
    for (const mark of node.marks) {
      if (mark.type.name === "topicTag") {
        marks.push(mark.attrs);
      }
    }

    return undefined;
  });

  return marks;
};

describe("topic tag hydration", () => {
  it("drops the cashtag mark while the draft is serialized as markdown", () => {
    expect(
      markdownFromHTML('<p><span data-topic-tag="cashtag">$AAPL</span></p>')
    ).toBe("$AAPL");
  });

  it("re-applies the mark when markdown replaces the whole document", () => {
    const editor = createEditor({ extension: defineEditorExtension() });
    const { state } = editor;
    const hydrated = docFromParagraphs(["$AAPL"], state.schema);
    const next = state.apply(
      state.tr.replaceWith(0, state.doc.content.size, hydrated.content)
    );

    expect(topicTagMarks(next.doc)).toEqual([{ kind: "cashtag" }]);
  });

  it("leaves plain text alone when nothing matches", () => {
    const editor = createEditor({ extension: defineEditorExtension() });
    const { state } = editor;
    const hydrated = docFromParagraphs(["pay $100 now"], state.schema);
    const next = state.apply(
      state.tr.replaceWith(0, state.doc.content.size, hydrated.content)
    );

    expect(topicTagMarks(next.doc)).toEqual([]);
  });
});
