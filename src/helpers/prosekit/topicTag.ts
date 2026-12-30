import type { Editor } from "prosekit/core";
import {
  defineMarkSpec,
  definePlugin,
  OBJECT_REPLACEMENT_CHARACTER,
  union
} from "prosekit/core";
import { defineMarkRule } from "prosekit/extensions/mark-rule";
import type { Mark, MarkType, Node } from "prosekit/pm/model";
import type { Transaction } from "prosekit/pm/state";
import { PluginKey, ProseMirrorPlugin } from "prosekit/pm/state";
import { Regex } from "@/data/regex";
import type { EditorExtension } from "@/helpers/prosekit/extension";

export type TopicTagKind = "hashtag" | "cashtag";

export interface TopicTagAttrs {
  kind: TopicTagKind;
}

interface TopicTagPattern {
  kind: TopicTagKind;
  source: RegExp;
}

interface TopicTagRange {
  attrs: TopicTagAttrs;
  from: number;
  to: number;
}

/**
 * Single source of truth so the live mark rules and the bulk-content pass
 * below can never drift apart.
 */
const TOPIC_TAG_PATTERNS: TopicTagPattern[] = [
  { kind: "hashtag", source: Regex.hashtag },
  { kind: "cashtag", source: Regex.cashtag }
];

const TOPIC_TAG_NORMALIZER_KEY = new PluginKey("topic-tag-normalizer");

/** Fresh copy per use: a shared global regex leaks `lastIndex` between passes. */
const createTopicTagRegex = ({ source }: TopicTagPattern) =>
  new RegExp(source.source, source.flags);

const defineTopicTagSpec = () => {
  return defineMarkSpec<"topicTag", TopicTagAttrs>({
    attrs: {
      kind: { default: "hashtag" }
    },
    inclusive: false,
    name: "topicTag",
    parseDOM: [
      {
        getAttrs: (dom): TopicTagAttrs | false => {
          const el = dom as HTMLElement;
          const kind = el.getAttribute("data-topic-tag");

          if (kind === "hashtag" || kind === "cashtag") {
            return { kind };
          }

          return false;
        },
        tag: "span[data-topic-tag]"
      }
    ],
    toDOM(mark) {
      const attrs = mark.attrs as TopicTagAttrs;

      return ["span", { "data-topic-tag": attrs.kind }, 0];
    }
  });
};

const defineTopicTagMarkRules = () => {
  return union(
    TOPIC_TAG_PATTERNS.map((pattern) =>
      defineMarkRule({
        attrs: { kind: pattern.kind },
        regex: createTopicTagRegex(pattern),
        type: "topicTag"
      })
    )
  );
};

/**
 * Positions of every `#hashtag` / `$cashtag` in the document, computed exactly
 * like the mark rules do: one regex pass per text block.
 */
export const collectTopicTagRanges = (doc: Node): TopicTagRange[] => {
  const ranges: TopicTagRange[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) {
      return true;
    }

    if (node.type.spec.code) {
      return false;
    }

    const text = doc.textBetween(
      pos + 1,
      pos + 1 + node.content.size,
      undefined,
      OBJECT_REPLACEMENT_CHARACTER
    );

    for (const pattern of TOPIC_TAG_PATTERNS) {
      for (const match of text.matchAll(createTopicTagRegex(pattern))) {
        const index = match.index;

        if (index === undefined) {
          continue;
        }

        ranges.push({
          attrs: { kind: pattern.kind },
          from: pos + 1 + index,
          to: pos + 1 + index + match[0].length
        });
      }
    }

    return false;
  });

  return ranges.sort((a, b) => a.from - b.from || b.to - a.to);
};

const isRangeMarked = (doc: Node, mark: Mark, from: number, to: number) => {
  let marked = true;

  doc.nodesBetween(from, to, (node) => {
    if (node.isText && !mark.isInSet(node.marks)) {
      marked = false;
      return false;
    }

    return undefined;
  });

  return marked;
};

/**
 * Adds the marks that a bulk content replacement skipped. Returns whether the
 * transaction gained a step so callers can drop no-op transactions: an
 * `appendTransaction` that always produces one would loop forever.
 */
const addMissingTopicTagMarks = (
  tr: Transaction,
  doc: Node,
  markType: MarkType
): boolean => {
  let changed = false;

  for (const { attrs, from, to } of collectTopicTagRanges(doc)) {
    const mark = markType.create(attrs);

    if (isRangeMarked(doc, mark, from, to)) {
      continue;
    }

    tr.addMark(from, to, mark);
    changed = true;
  }

  return changed;
};

/**
 * Mark rules only run on a changed range, so content that lands in one shot -
 * `setMarkdown` hydration or a whole doc replacement - leaves cashtags
 * unhighlighted: a restored `$AAPL` draft shows the stock card while the text
 * keeps the default color. This backfills those marks on every document change.
 */
const defineTopicTagNormalizer = () =>
  definePlugin(({ schema }) => {
    const markType = schema.marks.topicTag;

    return new ProseMirrorPlugin({
      appendTransaction: (transactions, _oldState, newState) => {
        if (!markType || transactions.every((tr) => !tr.docChanged)) {
          return null;
        }

        const tr = newState.tr;

        if (!addMissingTopicTagMarks(tr, newState.doc, markType)) {
          return null;
        }

        tr.setMeta("addToHistory", false);
        return tr;
      },
      key: TOPIC_TAG_NORMALIZER_KEY
    });
  });

/**
 * Same pass as the normalizer, for content that never produced a transaction:
 * the editor's initial content when a draft is restored.
 */
export const applyTopicTagMarks = (editor: Editor<EditorExtension>): void => {
  if (!editor.mounted) {
    return;
  }

  const { doc, schema, tr } = editor.view.state;
  const markType = schema.marks.topicTag;

  if (!markType || !addMissingTopicTagMarks(tr, doc, markType)) {
    return;
  }

  tr.setMeta("addToHistory", false);
  tr.setMeta("scrollIntoView", false);
  editor.view.dispatch(tr);
};

/** Live #hashtag / $cashtag highlighting in the composer (plain text stays editable). */
export const defineTopicTag = () => {
  return union([
    defineTopicTagSpec(),
    defineTopicTagMarkRules(),
    defineTopicTagNormalizer()
  ]);
};
