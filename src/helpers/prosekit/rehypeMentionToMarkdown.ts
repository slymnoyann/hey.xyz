import type { Root } from "hast";
import { visitParents } from "unist-util-visit-parents";
import {
  accountMentionHandleFromHast,
  formatAccountMentionMarkdown
} from "@/helpers/prosekit/mentionMarkdown";

/**
 * Rehype plugin to convert mention elements to markdown-safe text.
 *
 * eg: #devs -> #0x21F278F492416652d7Bf9871c280C19A209337f5
 * eg: @hey (account node) -> @lens/hey
 */
export function rehypeMentionToMarkdown() {
  return (tree: Root) => {
    visitParents(tree, "element", (node: any, ancestors: any[]) => {
      if (node.tagName !== "span" || !node.properties) {
        return;
      }

      if (node.properties.dataMention === "group" && node.properties.dataId) {
        const dataId = String(node.properties.dataId);
        node.children = [{ type: "text", value: `#${dataId}` }];
        return;
      }

      if (node.properties.dataMention !== "account") {
        return;
      }

      const handle = accountMentionHandleFromHast(node);

      if (!handle) {
        return;
      }

      const parent = ancestors[ancestors.length - 1];

      if (!parent?.children) {
        return;
      }

      const index = parent.children.indexOf(node);

      if (index < 0) {
        return;
      }

      parent.children[index] = {
        type: "text",
        value: formatAccountMentionMarkdown(handle)
      };
    });
  };
}
