import type {
  MarkupBlockNode,
  MarkupInlineNode
} from "@/helpers/markup/parseLightMarkup";

type IsHiddenLink = (label: string) => boolean;

const INVISIBLE_ONLY = /^[\u200B\uFEFF\s]*$/;

const isInvisible = (
  node: MarkupInlineNode,
  isHiddenLink: IsHiddenLink
): boolean => {
  switch (node.type) {
    case "break":
      return true;
    case "text":
      return INVISIBLE_ONLY.test(node.value);
    case "link":
      return isHiddenLink(node.label);
    case "emoji":
      return false;
    default:
      return node.children.every((child) => isInvisible(child, isHiddenLink));
  }
};

const holdsHiddenLink = (
  node: MarkupInlineNode,
  isHiddenLink: IsHiddenLink
): boolean =>
  node.type === "link"
    ? isHiddenLink(node.label)
    : "children" in node &&
      node.children.some((child) => holdsHiddenLink(child, isHiddenLink));

/**
 * A link that became the card under a post is left out of its text. Its line,
 * and the blank one people put before it, have to go as well: they stood as
 * 40px of nothing between the text and the card.
 */
export const trimHiddenTail = (
  blocks: MarkupBlockNode[],
  isHiddenLink: IsHiddenLink
): MarkupBlockNode[] => {
  const last = blocks.at(-1);

  if (last?.type !== "paragraph") {
    return blocks;
  }

  const lastShown = last.children.findLastIndex(
    (node) => !isInvisible(node, isHiddenLink)
  );
  const tail = last.children.slice(lastShown + 1);

  if (!tail.some((node) => holdsHiddenLink(node, isHiddenLink))) {
    return blocks;
  }

  const rest = blocks.slice(0, -1);

  if (lastShown >= 0) {
    return [
      ...rest,
      { ...last, children: last.children.slice(0, lastShown + 1) }
    ];
  }

  return rest.slice(0, rest.findLastIndex(({ type }) => type !== "spacer") + 1);
};
