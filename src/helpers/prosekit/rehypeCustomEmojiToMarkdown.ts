import type { Root } from "hast";
import { visitParents } from "unist-util-visit-parents";
import { formatCustomEmojiMarkdown } from "@/helpers/prosekit/customEmojiMarkdown";

/**
 * Convert composer custom-emoji nodes back to `:alias:` shortcodes.
 */
export const rehypeCustomEmojiToMarkdown = () => {
  return (tree: Root) => {
    visitParents(tree, "element", (node: any, ancestors: any[]) => {
      const isCustomEmojiSpan =
        node.tagName === "span" && node.properties?.dataCustomEmoji;
      const isCustomEmojiImg =
        node.tagName === "img" && node.properties?.dataCustomEmoji;

      if (!isCustomEmojiSpan && !isCustomEmojiImg) {
        return;
      }

      const alias = String(node.properties.dataCustomEmoji);
      const parent = ancestors[ancestors.length - 1];

      if (!parent?.children || !alias) {
        return;
      }

      const index = parent.children.indexOf(node);

      if (index < 0) {
        return;
      }

      parent.children[index] = {
        type: "text",
        value: formatCustomEmojiMarkdown(alias)
      };
    });
  };
};
