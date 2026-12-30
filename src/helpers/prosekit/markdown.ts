import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { repairCollapsedAutolink } from "@/helpers/markup/repairCollapsedAutolink";
import { embedCustomEmojisInHtml } from "@/helpers/prosekit/customEmojiMarkdown";
import { embedAccountMentionsInHtml } from "@/helpers/prosekit/mentionMarkdown";
import { rehypeCustomEmojiToMarkdown } from "@/helpers/prosekit/rehypeCustomEmojiToMarkdown";
import { rehypeMentionToMarkdown } from "@/helpers/prosekit/rehypeMentionToMarkdown";
import {
  encodeExtraMarkdownBlankLines,
  rehypePreserveEmptyParagraphs,
  sanitizeBlueskyNewlines,
  toBlueskySavedMarkdown
} from "@/helpers/prosekit/rehypePreserveEmptyParagraphs";
import { customBreakHandler } from "./remarkBreakHandler";
import { remarkLinkProtocol } from "./remarkLinkProtocol";

// By default, remark-stringify escapes underscores (i.e. "_" => "\_"). We want
// to disable this behavior so that we can have underscores in mention usernames.
const unescapeUnderscore = (str: string) => {
  return str.replace(/(^|[^\\])\\_/g, "$1_");
};

// remark-stringify escapes a paragraph-leading `#` so the line is not read as
// an ATX heading. Topic tags are plain text here (never headings), so saving
// `\#heyyz` would leak the backslash into post bodies. Keep tags clean.
const unescapeTopicTagMarker = (str: string) => {
  return str.replace(/\\([#$])(?=[\dA-Za-z])/g, "$1");
};

export const markdownFromHTML = (html: string): string => {
  const markdown = unified()
    .use(rehypeParse)
    .use(rehypePreserveEmptyParagraphs)
    .use(rehypeCustomEmojiToMarkdown)
    .use(rehypeMentionToMarkdown)
    .use(rehypeRemark, { newlines: true })
    .use(remarkGfm)
    .use(remarkLinkProtocol)
    .use(remarkStringify, {
      handlers: { break: customBreakHandler, hardBreak: customBreakHandler }
    })
    .processSync(html)
    .toString();

  return repairCollapsedAutolink(
    toBlueskySavedMarkdown(unescapeTopicTagMarker(unescapeUnderscore(markdown)))
  );
};

const unwrapRemarkParagraph = (html: string): string => {
  const trimmed = html.trim();
  const matched = /^<p>([\s\S]*)<\/p>$/i.exec(trimmed);

  return matched ? matched[1] : trimmed;
};

export const htmlFromMarkdown = (markdown: string): string => {
  // Mentions and custom emojis must be embedded AFTER remark-html. Injecting
  // composer spans before remark drops them (and can wipe neighboring marks).
  const html = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkHtml)
    .processSync(encodeExtraMarkdownBlankLines(markdown))
    .toString()
    .replace(/>\n+</g, "><");

  return embedCustomEmojisInHtml(embedAccountMentionsInHtml(html));
};

const isSpacerLine = (line: string): boolean =>
  line.replace(/[\u200B\uFEFF\s]/g, "").length === 0;

export const htmlFromComposerMarkdown = (markdown: string): string => {
  if (!markdown) {
    return "";
  }

  return sanitizeBlueskyNewlines(markdown)
    .replace(/\n+$/g, "")
    .split("\n")
    .map((line) => {
      if (!line.length || isSpacerLine(line)) {
        return "<p></p>";
      }

      return `<p>${unwrapRemarkParagraph(htmlFromMarkdown(line))}</p>`;
    })
    .join("");
};
