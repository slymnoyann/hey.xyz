import { LENS_NAMESPACE } from "@/data/constants";
import {
  accountMentionMarkdownPattern,
  createAccountMentionMarkdownPattern
} from "@/helpers/accountMentionPattern";

export { accountMentionMarkdownPattern, createAccountMentionMarkdownPattern };

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const formatAccountMentionMarkdown = (handle: string): string =>
  `@${LENS_NAMESPACE}${handle}`;

export const normalizeAccountMentionHandle = (raw: string): string =>
  raw
    .replace(/^@/, "")
    .replace(new RegExp(`^${LENS_NAMESPACE}`, "i"), "")
    .toLowerCase();

const buildAccountMentionComposerHtml = (handle: string, id = ""): string => {
  const safeHandle = escapeHtml(handle);
  const safeId = escapeHtml(id);

  return `<span data-mention="account" data-id="${safeId}" data-value="${safeHandle}"><span>@</span><span class="hidden">${LENS_NAMESPACE}</span><span>${safeHandle}</span></span>`;
};

/** Replace `@namespace/handle` mentions in HTML text nodes (between tags). */
export const embedAccountMentionsInHtml = (html: string): string => {
  if (!html.includes("@")) {
    return html;
  }

  return html.replace(/(^|>)([^<]*)/g, (full, prefix: string, text: string) => {
    if (!text.includes("@")) {
      return full;
    }

    const withMentions = text.replace(
      createAccountMentionMarkdownPattern(),
      (_match, _namespace, handle: string) =>
        buildAccountMentionComposerHtml(handle)
    );

    return `${prefix}${withMentions}`;
  });
};

interface HastElementLike {
  children?: HastNodeLike[];
  properties?: Record<string, unknown>;
  tagName?: string;
  type?: string;
  value?: string;
}

type HastNodeLike = HastElementLike | { type: string; value?: string };

const readHastText = (node: HastNodeLike | undefined): string => {
  if (!node) {
    return "";
  }

  if (node.type === "text" && "value" in node && node.value) {
    return node.value;
  }

  if (!("children" in node) || !node.children?.length) {
    return "";
  }

  return node.children.map((child) => readHastText(child)).join("");
};

export const accountMentionHandleFromHast = (
  node: HastElementLike
): string | null => {
  const dataValue = node.properties?.dataValue;

  if (typeof dataValue === "string" && dataValue.length > 0) {
    return normalizeAccountMentionHandle(dataValue);
  }

  const text = normalizeAccountMentionHandle(readHastText(node));

  if (!text) {
    return null;
  }

  return text;
};
