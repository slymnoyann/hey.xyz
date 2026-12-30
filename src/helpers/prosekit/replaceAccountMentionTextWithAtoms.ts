import type { Node as ProseMirrorNode } from "prosekit/pm/model";
import type { EditorView } from "prosekit/pm/view";
import { extractAccountMentionTextTokens } from "@/helpers/extractPastedAccountMentionHandles";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";

interface AccountMentionAtomReplacement {
  address: string;
  localName: string;
}

interface MentionTextRange {
  from: number;
  localName: string;
  to: number;
}

const isInsideMention = (
  ranges: ReadonlyArray<{ from: number; to: number }>,
  from: number,
  to: number
): boolean => ranges.some((range) => from >= range.from && to <= range.to);

const collectMentionNodeRanges = (
  doc: ProseMirrorNode
): Array<{ from: number; to: number }> => {
  const ranges: Array<{ from: number; to: number }> = [];

  doc.descendants((node, pos) => {
    if (node.type.name === "mention") {
      ranges.push({ from: pos, to: pos + node.nodeSize });
    }
  });

  return ranges;
};

const collectAccountMentionTextRanges = (
  doc: ProseMirrorNode
): MentionTextRange[] => {
  const mentionNodes = collectMentionNodeRanges(doc);
  const ranges: MentionTextRange[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) {
      return;
    }

    for (const token of extractAccountMentionTextTokens(node.text)) {
      const from = pos + token.index;
      const to = from + token.length;

      if (isInsideMention(mentionNodes, from, to)) {
        continue;
      }

      ranges.push({
        from,
        localName: token.localName,
        to
      });
    }
  });

  return ranges.sort((left, right) => right.from - left.from);
};

export const uniqueUnresolvedAccountMentionLocalNames = (
  doc: ProseMirrorNode
): string[] => {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const range of collectAccountMentionTextRanges(doc)) {
    const key = range.localName.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    names.push(range.localName);
  }

  return names;
};

export const replaceAccountMentionTextWithAtoms = (
  view: EditorView,
  replacements: ReadonlyArray<AccountMentionAtomReplacement>
): boolean => {
  const mentionType = view.state.schema.nodes.mention;

  if (!mentionType) {
    return false;
  }

  const byLocalName = new Map<string, AccountMentionAtomReplacement>();

  for (const replacement of replacements) {
    const key = normalizeAccountMentionHandle(
      replacement.localName
    ).toLowerCase();

    if (key) {
      byLocalName.set(key, replacement);
    }
  }

  if (byLocalName.size === 0) {
    return false;
  }

  const ranges = collectAccountMentionTextRanges(view.state.doc).filter(
    (range) => byLocalName.has(range.localName.toLowerCase())
  );

  if (!ranges.length) {
    return false;
  }

  let { tr } = view.state;
  let didReplace = false;

  for (const range of ranges) {
    const replacement = byLocalName.get(range.localName.toLowerCase());

    if (!replacement) {
      continue;
    }

    const mappedFrom = tr.mapping.map(range.from);
    const mappedTo = tr.mapping.map(range.to);

    if (mappedFrom >= mappedTo) {
      continue;
    }

    tr = tr.replaceWith(
      mappedFrom,
      mappedTo,
      mentionType.create({
        id: replacement.address,
        kind: "account",
        value: replacement.localName
      })
    );
    didReplace = true;
  }

  if (!didReplace) {
    return false;
  }

  view.dispatch(tr.scrollIntoView());
  return true;
};
