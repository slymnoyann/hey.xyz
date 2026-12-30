/**
 * The HTML that components/Shared/Markup renders, built as a string so the
 * server view can show it before React runs. It uses the same parser and
 * link helpers; markupHtml.test.tsx keeps it equal to the React output.
 */
import { Regex } from "@/data/regex";
import {
  expandCustomEmojiShortcodes,
  getCustomEmojiShortcodeForSrc,
  isCustomEmojiSrc
} from "@/helpers/emojis/customEmojis";
import {
  normalizeCashtagToken,
  normalizeHashtagToken
} from "@/helpers/extractHashtagsFromContent";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import { getGroupPath } from "@/helpers/groupSlugs";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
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
import {
  findPostMentionForTitle,
  localHandleFromAccountMention,
  mentionLocalSlug
} from "@/helpers/resolvePostMentionLookup";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import trimify from "@/helpers/trimify";
import type { PostMentionFragment } from "@/indexer/generated";

export interface MarkupHtmlOptions {
  interactiveLinks?: boolean;
  keepInlineEmphasis?: boolean;
  linkPreviewUrl?: string | null;
  mentions?: PostMentionFragment[];
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

const LINK_CLASS =
  "underline-offset-2 outline-hidden hover:underline focus-visible:underline";
const EXTERNAL_CLASS =
  "inline max-w-full min-w-0 leading-inherit text-brand-text no-underline underline-offset-2 hover:underline";
const MAX_PATH_DISPLAY_LEN = 34;

const slug = (prefix: string, value: string): string =>
  `<span class="text-brand-text" translate="no">${escapeHtml(prefix)}${escapeHtml(value)}</span>`;

const routerLink = (
  to: string,
  className: string,
  inner: string,
  extra = ""
): string =>
  `<a class="${className}"${extra} href="${escapeHtml(to)}" data-discover="true">${inner}</a>`;

/** The slug in its `AccountHoverCard`, as `MarkupLink/Mention` draws it. */
const accountMention = (name: string, interactive: boolean): string => {
  const label = slug("@", name);

  if (!interactive) {
    return label;
  }

  return routerLink(
    `/u/${name}`,
    LINK_CLASS,
    `<span class="relative inline-flex min-w-0 max-w-full underline-offset-2 hover:underline">${label}</span>`
  );
};

const accountHandleFromTitle = (title: string): string | null => {
  if (!title.startsWith("@")) {
    return null;
  }

  const name = mentionLocalSlug(title);

  return name && Regex.username.test(name) ? name : null;
};

const mention = (
  title: string,
  mentions: PostMentionFragment[],
  interactive: boolean
): string => {
  const found = findPostMentionForTitle(mentions, title);

  if (!found) {
    return escapeHtml(title);
  }

  if (found.__typename === "GroupMention") {
    const label = slug("", found.replace.to);

    return interactive
      ? routerLink(getGroupPath(found.replace.from.slice(1)), LINK_CLASS, label)
      : label;
  }

  if (found.__typename === "AccountMention" || "account" in found) {
    return accountMention(localHandleFromAccountMention(found), interactive);
  }

  const name = accountHandleFromTitle(title);

  return name ? accountMention(name, interactive) : escapeHtml(title);
};

const hashtag = (title: string, interactive: boolean): string => {
  const isCashtag = title.startsWith("$");
  const tag = isCashtag
    ? normalizeCashtagToken(title)
    : normalizeHashtagToken(title);

  if (!tag) {
    return escapeHtml(title);
  }

  const label = slug(
    isCashtag ? "$" : "#",
    isCashtag ? title.replace(/^\$+/, "") : tag
  );

  return interactive ? routerLink(`/topic/${tag}`, LINK_CLASS, label) : label;
};

const externalLink = (
  title: string,
  content: string,
  previewUrl: string | null,
  interactive: boolean
): string => {
  if (shouldHideInlinePreviewLink(content, title, previewUrl)) {
    return "";
  }

  const href = sanitizeHttpUrl(
    title.includes("://") ? title : `https://${title}`
  );

  if (!href) {
    return "";
  }

  const url = injectReferrerToUrl(href);
  const parts = getExternalLinkDisplayParts(href);
  const path =
    parts?.pathQueryHash && parts.pathQueryHash.length > MAX_PATH_DISPLAY_LEN
      ? `${parts.pathQueryHash.slice(0, MAX_PATH_DISPLAY_LEN - 1)}…`
      : (parts?.pathQueryHash ?? "");
  const inner = escapeHtml(parts ? `${parts.hostname}${path}` : title);

  if (!interactive) {
    return `<span class="${EXTERNAL_CLASS}" title="${escapeHtml(url)}">${inner}</span>`;
  }

  try {
    const parsed = new URL(url);

    if (parsed.origin === window.location.origin) {
      return routerLink(
        `${parsed.pathname}${parsed.search}${parsed.hash}`,
        EXTERNAL_CLASS,
        inner,
        ` title="${escapeHtml(url)}"`
      );
    }
  } catch {
    // Not a URL: rendered as an external link below.
  }

  return `<a class="${EXTERNAL_CLASS}" href="${escapeHtml(url)}" rel="ugc nofollow noopener noreferrer" target="_blank" title="${escapeHtml(url)}">${inner}</a>`;
};

interface Context {
  content: string;
  interactive: boolean;
  keepEmphasis: boolean;
  mentions: PostMentionFragment[];
  previewUrl: string | null;
}

const link = (title: string, context: Context): string => {
  if (!title) {
    return "";
  }

  if (title.startsWith("@")) {
    return mention(title, context.mentions, context.interactive);
  }

  if (title.startsWith("#")) {
    return findPostMentionForTitle(context.mentions, title) ||
      /^#0x[a-fA-F0-9]{40}$/i.test(title)
      ? mention(title, context.mentions, context.interactive)
      : hashtag(title, context.interactive);
  }

  if (title.startsWith("$")) {
    return hashtag(title, context.interactive);
  }

  return externalLink(
    title,
    context.content,
    context.previewUrl,
    context.interactive
  );
};

const inline = (nodes: MarkupInlineNode[], context: Context): string =>
  nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return escapeHtml(node.value);
        case "break":
          return "<br>";
        case "link":
          return link(node.label, context);
        case "emoji":
          return isCustomEmojiSrc(node.src)
            ? `<img alt="${escapeHtml(getCustomEmojiShortcodeForSrc(node.src) ?? node.alt)}" class="mx-0.5 inline-block size-[1.25em] object-contain align-[-0.2em]" draggable="false" height="20" src="${escapeHtml(node.src)}" width="20">`
            : "";
        case "strong":
        case "emphasis":
        case "delete": {
          const children = inline(node.children, context);
          const tag = { delete: "del", emphasis: "em", strong: "strong" }[
            node.type
          ];
          return context.keepEmphasis
            ? `<${tag}>${children}</${tag}>`
            : children;
        }
        default:
          return "";
      }
    })
    .join("");

const block = (node: MarkupBlockNode, context: Context): string => {
  if (node.type === "spacer") {
    return '<p aria-hidden="true"><br></p>';
  }

  if (node.type === "list") {
    const tag = node.ordered ? "ol" : "ul";
    return `<${tag}>${node.items.map((item) => `<li>${inline(item, context)}</li>`).join("")}</${tag}>`;
  }

  return `<p>${inline(node.children, context)}</p>`;
};

/** Inner HTML of the Markup wrapper div; "" when Markup renders nothing. */
export const markupHtml = (
  children: string,
  {
    interactiveLinks = true,
    keepInlineEmphasis = true,
    linkPreviewUrl = null,
    mentions = []
  }: MarkupHtmlOptions = {}
): string => {
  const content = sanitizeUnpairedSurrogates(
    decodeHtmlEntities(trimify(children))
  );

  if (!content) {
    return "";
  }

  const markdown = encodeExtraMarkdownBlankLines(
    expandCustomEmojiShortcodes(normalizeLooseMarkdownEmphasis(content))
  );
  const context: Context = {
    content,
    interactive: interactiveLinks,
    keepEmphasis: keepInlineEmphasis,
    mentions,
    previewUrl: linkPreviewUrl
  };

  const blocks = markdown ? parseLightMarkup(markdown) : [];

  return (
    linkPreviewUrl
      ? trimHiddenTail(blocks, (label) =>
          shouldHideInlinePreviewLink(content, label, linkPreviewUrl)
        )
      : blocks
  )
    .map((node) => block(node, context))
    .join("");
};
