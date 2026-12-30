import { Fragment, memo, type ReactNode, useMemo } from "react";
import {
  expandCustomEmojiShortcodes,
  getCustomEmojiShortcodeForSrc,
  isCustomEmojiSrc
} from "@/helpers/emojis/customEmojis";
import { shouldHideInlinePreviewLink } from "@/helpers/isSameLinkAsPreview";
import { decodeHtmlEntities } from "@/helpers/markdownToPlainText";
import normalizeLooseMarkdownEmphasis from "@/helpers/markup/normalizeLooseMarkdownEmphasis";
import {
  type MarkupBlockNode,
  type MarkupInlineNode,
  parseLightMarkup
} from "@/helpers/markup/parseLightMarkup";
import { trimHiddenTail } from "@/helpers/markup/trimHiddenTail";
import { encodeExtraMarkdownBlankLines } from "@/helpers/prosekit/rehypePreserveEmptyParagraphs";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import trimify from "@/helpers/trimify";
import type { PostMentionFragment } from "@/indexer/generated";
import MarkupLink from "./MarkupLink";

// The alt is the shortcode, so copying a post and pasting it into the
// composer brings the sticker back instead of the words "pink-blossom".
const CustomEmojiImage = ({ alt, src }: { alt: string; src: string }) => (
  <img
    alt={getCustomEmojiShortcodeForSrc(src) ?? alt}
    className="mx-0.5 inline-block size-[1.25em] object-contain align-[-0.2em]"
    draggable={false}
    height={20}
    src={src}
    width={20}
  />
);

interface MarkupProps {
  children: string;
  className?: string;
  interactiveLinks?: boolean;
  /**
   * When false (feed / profile cards), strip bold / italic / strikethrough.
   * Post detail keeps them (default).
   */
  keepInlineEmphasis?: boolean;
  linkPreviewUrl?: string | null;
  mentions?: PostMentionFragment[];
}

const areMentionsEqual = (
  left: PostMentionFragment[] = [],
  right: PostMentionFragment[] = []
): boolean => {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((mention, index) => {
    const other = right[index];
    return (
      mention.__typename === other?.__typename &&
      "account" in mention === "account" in (other ?? {}) &&
      "group" in mention === "group" in (other ?? {}) &&
      ("account" in mention ? mention.account : undefined) ===
        (other && "account" in other ? other.account : undefined) &&
      ("namespace" in mention ? mention.namespace : undefined) ===
        (other && "namespace" in other ? other.namespace : undefined) &&
      ("group" in mention ? mention.group : undefined) ===
        (other && "group" in other ? other.group : undefined) &&
      mention.replace?.from === other?.replace?.from &&
      ("to" in mention.replace ? mention.replace.to : undefined) ===
        (other?.replace && "to" in other.replace ? other.replace.to : undefined)
    );
  });
};

interface RenderContext {
  interactiveLinks: boolean;
  keepInlineEmphasis: boolean;
  linkPreviewUrl: string | null;
  markupContent: string;
  mentions: PostMentionFragment[];
}

const renderInline = (
  nodes: MarkupInlineNode[],
  context: RenderContext,
  keyPrefix: string
): ReactNode[] =>
  nodes.map((node, index): ReactNode => {
    const key = `${keyPrefix}-${index}`;

    switch (node.type) {
      case "text":
        return node.value;
      case "break":
        return <br key={key} />;
      case "link":
        return (
          <MarkupLink
            interactiveLinks={context.interactiveLinks}
            key={key}
            linkPreviewUrl={context.linkPreviewUrl}
            markupContent={context.markupContent}
            mentions={context.mentions}
            title={node.label}
          />
        );
      case "emoji":
        return isCustomEmojiSrc(node.src) ? (
          <CustomEmojiImage alt={node.alt} key={key} src={node.src} />
        ) : null;
      case "strong":
        return context.keepInlineEmphasis ? (
          <strong key={key}>{renderInline(node.children, context, key)}</strong>
        ) : (
          <Fragment key={key}>
            {renderInline(node.children, context, key)}
          </Fragment>
        );
      case "emphasis":
        return context.keepInlineEmphasis ? (
          <em key={key}>{renderInline(node.children, context, key)}</em>
        ) : (
          <Fragment key={key}>
            {renderInline(node.children, context, key)}
          </Fragment>
        );
      case "delete":
        return context.keepInlineEmphasis ? (
          <del key={key}>{renderInline(node.children, context, key)}</del>
        ) : (
          <Fragment key={key}>
            {renderInline(node.children, context, key)}
          </Fragment>
        );
      default:
        return null;
    }
  });

const renderBlock = (
  block: MarkupBlockNode,
  index: number,
  context: RenderContext
): ReactNode => {
  if (block.type === "spacer") {
    return (
      <p aria-hidden="true" key={`spacer-${index}`}>
        <br />
      </p>
    );
  }

  if (block.type === "list") {
    const ListTag = block.ordered ? "ol" : "ul";

    return (
      <ListTag key={`list-${index}`}>
        {block.items.map((item, itemIndex) => (
          <li key={`list-${index}-${itemIndex}`}>
            {renderInline(item, context, `list-${index}-${itemIndex}`)}
          </li>
        ))}
      </ListTag>
    );
  }

  return (
    <p key={`p-${index}`}>
      {renderInline(block.children, context, `p-${index}`)}
    </p>
  );
};

const Markup = ({
  children,
  className = "",
  interactiveLinks = true,
  keepInlineEmphasis = true,
  linkPreviewUrl = null,
  mentions = []
}: MarkupProps) => {
  const trimmedContent = useMemo(
    () => sanitizeUnpairedSurrogates(decodeHtmlEntities(trimify(children))),
    [children]
  );

  // Always normalize loose emphasis (`**bold **`) so the feed strip removes the
  // markers instead of leaving raw `**` visible.
  const markdownContent = useMemo(
    () =>
      encodeExtraMarkdownBlankLines(
        expandCustomEmojiShortcodes(
          normalizeLooseMarkdownEmphasis(trimmedContent)
        )
      ),
    [trimmedContent]
  );

  const blocks = useMemo(() => {
    const parsed = markdownContent ? parseLightMarkup(markdownContent) : [];

    return linkPreviewUrl
      ? trimHiddenTail(parsed, (label) =>
          shouldHideInlinePreviewLink(trimmedContent, label, linkPreviewUrl)
        )
      : parsed;
  }, [linkPreviewUrl, markdownContent, trimmedContent]);

  if (!trimmedContent) {
    return null;
  }

  const context: RenderContext = {
    interactiveLinks,
    keepInlineEmphasis,
    linkPreviewUrl,
    markupContent: trimmedContent,
    mentions
  };

  return (
    <div className={className}>
      {blocks.map((block, index) => renderBlock(block, index, context))}
    </div>
  );
};

export default memo(
  Markup,
  (prev, next) =>
    prev.children === next.children &&
    prev.className === next.className &&
    prev.interactiveLinks === next.interactiveLinks &&
    prev.keepInlineEmphasis === next.keepInlineEmphasis &&
    prev.linkPreviewUrl === next.linkPreviewUrl &&
    areMentionsEqual(prev.mentions, next.mentions)
);
