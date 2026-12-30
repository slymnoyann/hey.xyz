import { SITE_URL } from "@/data/constants";
import getAccount from "@/helpers/getAccount";
import getPostData from "@/helpers/getPostData";
import type { SharePayload } from "@/helpers/getShareChannels";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { normalizeMentionsForShare } from "@/helpers/normalizeMentionsForShare";
import { readOriginForRender } from "@/helpers/ssr/serverOrigin";
import type { PostFragment } from "@/indexer/generated";

type PostEmbedTheme = "light" | "dark";

const buildPostShareUrl = (post: Pick<PostFragment, "slug">): string => {
  return `${readOriginForRender()}/posts/${post.slug}`;
};

export const buildPostEmbedSnippet = (
  slug: string,
  theme: PostEmbedTheme = "light"
): string => {
  const safeSlug = slug.trim();
  const postUrl = `${SITE_URL}/posts/${safeSlug}`;
  const widgetsUrl = `${SITE_URL}/widgets.js`;

  return [
    `<blockquote class="hey-embed" data-hey-post="${safeSlug}" data-theme="${theme}">`,
    `  <a href="${postUrl}">View on Hey</a>`,
    "</blockquote>",
    `<script async src="${widgetsUrl}" charset="utf-8"></script>`
  ].join("\n");
};

const buildPostShareText = (post: PostFragment): string => {
  const postData = getPostData(post.metadata);
  const rawContent = postData?.content?.trim();

  if (rawContent) {
    const plainContent = normalizeMentionsForShare(
      markdownToPlainText(rawContent),
      post.mentions
    ).trim();

    if (plainContent) {
      return truncatePlainTextForShare(plainContent);
    }
  }

  const fallbackTitle =
    postData?.title?.trim() ||
    (postData?.asset?.type === "Audio" &&
    postData.asset.title &&
    postData.asset.title !== "Untitled"
      ? postData.asset.title.trim()
      : "");

  if (fallbackTitle) {
    const plainTitle = markdownToPlainText(fallbackTitle).trim();

    if (plainTitle) {
      return truncatePlainTextForShare(plainTitle);
    }
  }

  const { name, username } = getAccount(post.author);

  if (
    username &&
    !username.startsWith("#") &&
    username !== "..." &&
    username !== "deleted"
  ) {
    return `@${username.replace(/^@/, "")} on Hey`;
  }

  return `${name || username.replace(/^#/, "@")} on Hey`;
};

export const buildPostSharePayload = (post: PostFragment): SharePayload => {
  const url = buildPostShareUrl(post);
  const text = buildPostShareText(post);
  const { name } = getAccount(post.author);

  return {
    text,
    title: `${name} • Hey`,
    url
  };
};
