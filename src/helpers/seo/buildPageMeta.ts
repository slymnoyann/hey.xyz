import {
  DEFAULT_AVATAR,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  TRANSFORMS
} from "@/data/constants";
import { getMetadataContentWarning } from "@/helpers/contentWarning";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import imageKit from "@/helpers/imageKit";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { isRepost } from "@/helpers/postHelpers";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import { VISIBLE_CONTENT_IMAGE_TRANSFORM } from "@/helpers/seo/visibleContentImage";
import type { AccountLiteFragment, AnyPostFragment } from "@/indexer/generated";

export { hasSensitiveContentWarning } from "@/helpers/contentWarning";

type PostOgMediaKind = "image" | "video" | "audio" | "text";

export interface OgImageTag {
  alt?: string;
  height?: number;
  url: string;
  width?: number;
}

export interface PostOgMedia {
  /** Absolute image used for Open Graph / Twitter cards (may fall back to avatar). */
  image: string;
  /** Up to 4 content images for multi og:image tags. */
  images: string[];
  /** Content images with their own alt text and transformed dimensions. */
  imageTags: OgImageTag[];
  kind: PostOgMediaKind;
  video?: string;
  videoWidth?: number;
  videoHeight?: number;
  /** Real post media only — never author avatar or site default. Used for OG tags. */
  contentImage?: string;
  /** Same asset as the on-page <img src> (feed transform / GIF original). */
  visibleContentImage?: string;
  durationSeconds?: number;
  hasContentMedia: boolean;
  isSensitive: boolean;
}

export const OG_PLAYER_MAX_EDGE = 1280;
export const TWITTER_IMAGE_ALT_MAX = 420;

export const truncateTwitterImageAlt = (alt: string): string => {
  const characters = Array.from(alt);
  if (characters.length <= TWITTER_IMAGE_ALT_MAX) {
    return alt;
  }

  return characters.slice(0, TWITTER_IMAGE_ALT_MAX).join("");
};

/** ImageKit `tr:w-1200` keeps ratio and upscales, so the declared width is 1200. */
export const ogContentImageDimensions = (
  width?: number,
  height?: number
): { height: number; width: number } | undefined => {
  if (!width || !height || width <= 0 || height <= 0) {
    return undefined;
  }

  return {
    height: Math.max(1, Math.round((1200 * height) / width)),
    width: 1200
  };
};

export const fitPlayerDimensions = (
  width: number,
  height: number
): { height: number; width: number } => {
  const longEdge = Math.max(width, height);
  if (longEdge <= OG_PLAYER_MAX_EDGE) {
    return { height, width };
  }

  const scale = OG_PLAYER_MAX_EDGE / longEdge;
  return {
    height: Math.max(1, Math.round(height * scale)),
    width: Math.max(1, Math.round(width * scale))
  };
};

const MAX_OG_IMAGES = 4;

export const resolveTwitterCard = (
  image: string,
  hasContentMedia: boolean
): "summary" | "summary_large_image" => {
  if (!hasContentMedia) {
    return "summary";
  }

  if (image === DEFAULT_OG_IMAGE || image === DEFAULT_AVATAR) {
    return "summary";
  }

  return "summary_large_image";
};

export const buildOembedDiscoveryUrl = (canonicalUrl: string): string =>
  `${SITE_URL}/oembed?format=json&url=${encodeURIComponent(canonicalUrl)}`;

export const normalizeCanonicalPath = (pathname: string): string => {
  if (!pathname || pathname === "/") {
    return "/";
  }

  const trimmed = pathname.replace(/\/+$/, "") || "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
};

export const buildCanonicalUrl = (pathname: string): string => {
  const path = normalizeCanonicalPath(pathname);
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
};

export const stripMarkdownExtensionFromPath = (pathname: string): string => {
  const path = normalizeCanonicalPath(pathname);
  if (path === "/") {
    return "/";
  }

  if (/\/index\.(html\.)?md$/i.test(path)) {
    const parent = path.replace(/\/index\.(html\.)?md$/i, "");
    return parent === "" ? "/" : parent;
  }

  if (/\.html\.md$/i.test(path)) {
    return path.replace(/\.html\.md$/i, "") || "/";
  }

  if (/\.md$/i.test(path)) {
    return path.replace(/\.md$/i, "") || "/";
  }

  return path;
};

export const htmlPathToMarkdownPath = (pathname: string): string => {
  const path = stripMarkdownExtensionFromPath(pathname);
  return path === "/" ? "/index.md" : `${path}.md`;
};

const MARKDOWN_ALTERNATE_STATIC_PATHS = new Set([
  "/",
  "/how-it-works",
  "/developer",
  "/social-payment",
  "/social-payment/leaderboard",
  "/leaderboard",
  "/user-rewards",
  "/referral",
  "/premium",
  "/support",
  "/terms",
  "/privacy",
  "/guidelines",
  "/copyright",
  "/embed",
  "/bot",
  "/community"
]);

export const hasMarkdownAlternate = (pathname: string): boolean => {
  const path = stripMarkdownExtensionFromPath(pathname);
  if (MARKDOWN_ALTERNATE_STATIC_PATHS.has(path)) {
    return true;
  }

  return (
    /^\/posts\/[A-Za-z0-9]+(?:\/quotes)?$/.test(path) ||
    /^\/embed\/posts\/[A-Za-z0-9]+$/.test(path) ||
    /^\/u\/[^/]+$/.test(path) ||
    /^\/account\/0x[a-fA-F0-9]{40}$/.test(path) ||
    /^\/g\/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})$/.test(path)
  );
};

export const buildMarkdownAlternateUrl = (pathname: string): string =>
  buildCanonicalUrl(htmlPathToMarkdownPath(pathname));

export const buildLlmsTxtUrl = (): string => buildCanonicalUrl("/llms.txt");

/** Stable iframe player URL for VideoObject.embedUrl / twitter:player. */
export const buildPostVideoEmbedUrl = (
  slug?: string | null
): string | undefined => {
  const safeSlug = slug?.toString().trim();
  if (!safeSlug) {
    return undefined;
  }

  return buildCanonicalUrl(`/embed/posts/${encodeURIComponent(safeSlug)}`);
};

export const buildMetaDescription = (
  text?: string | null,
  maxLength = 160
): string | undefined => {
  if (!text?.trim()) {
    return undefined;
  }

  const plain = markdownToPlainText(text);

  if (!plain) {
    return undefined;
  }

  return truncatePlainTextForShare(plain, maxLength);
};

export const resolveProfileCanonicalPath = (
  account: AccountLiteFragment
): string => getAccount(account).link;

const buildOgImageUrl = (
  image?: string | null,
  transform = "tr:w-1200,q-100"
): string => {
  if (!image?.trim()) {
    return DEFAULT_OG_IMAGE;
  }

  const sanitized = sanitizeDStorageUrl(image);

  if (!sanitized || !/^https?:\/\//.test(sanitized)) {
    return DEFAULT_OG_IMAGE;
  }

  return imageKit(sanitized, transform);
};

export const resolvePostOgMedia = (post: AnyPostFragment): PostOgMedia => {
  const targetPost = isRepost(post) ? post.repostOf : post;
  const metadata = targetPost.metadata;
  const isSensitive = Boolean(getMetadataContentWarning(metadata));

  if (isSensitive) {
    return {
      hasContentMedia: false,
      image: DEFAULT_OG_IMAGE,
      images: [],
      imageTags: [],
      isSensitive: true,
      kind: "text"
    };
  }

  const postData = getPostData(metadata);
  const authorImage = getAvatar(targetPost.author, TRANSFORMS.EXPANDED_AVATAR);
  const sources: Array<{
    alt?: string;
    height?: number;
    uri: string;
    width?: number;
  }> = [];

  const pushRawImage = (
    uri?: string | null,
    alt?: string,
    width?: number,
    height?: number
  ) => {
    if (!uri?.trim() || sources.length >= MAX_OG_IMAGES) {
      return;
    }

    const sanitized = sanitizeDStorageUrl(uri);
    if (
      !sanitized ||
      !/^https?:\/\//.test(sanitized) ||
      sources.some((source) => source.uri === sanitized)
    ) {
      return;
    }

    const trimmedAlt = alt?.trim();
    sources.push({
      ...(trimmedAlt ? { alt: trimmedAlt } : {}),
      ...(width && height ? { height, width } : {}),
      uri: sanitized
    });
  };

  if (postData?.asset?.type === "Image" && postData.asset.uri) {
    pushRawImage(
      postData.asset.uri,
      postData.asset.alt,
      postData.asset.width,
      postData.asset.height
    );
  }

  for (const attachment of postData?.attachments ?? []) {
    if (attachment.type === "Image" && attachment.uri) {
      pushRawImage(
        attachment.uri,
        attachment.alt,
        attachment.width,
        attachment.height
      );
    }
  }

  if (
    (postData?.asset?.type === "Video" || postData?.asset?.type === "Audio") &&
    postData.asset.cover
  ) {
    pushRawImage(postData.asset.cover);
  }

  const imageTags: OgImageTag[] = [];
  const images: string[] = [];
  const visibleImages: string[] = [];

  for (const source of sources) {
    const url = buildOgImageUrl(source.uri);
    if (!url || url === DEFAULT_OG_IMAGE) {
      continue;
    }

    const size = ogContentImageDimensions(source.width, source.height);
    images.push(url);
    const visible = getFeedAttachmentImageSrc(
      source.uri,
      VISIBLE_CONTENT_IMAGE_TRANSFORM
    );
    if (visible?.trim()) {
      visibleImages.push(visible);
    }
    imageTags.push({
      ...(source.alt ? { alt: source.alt } : {}),
      ...(size ?? {}),
      url
    });
  }

  const contentImage = images[0];
  const visibleContentImage = visibleImages[0];

  if (postData?.asset?.type === "Video") {
    const videoUri = postData.asset.uri?.trim();
    const durationSeconds =
      typeof postData.asset.durationSeconds === "number" &&
      postData.asset.durationSeconds > 0
        ? postData.asset.durationSeconds
        : undefined;
    const video =
      videoUri && /^https?:\/\//.test(videoUri) ? videoUri : undefined;

    const videoWidth = postData.asset.width;
    const videoHeight = postData.asset.height;
    const hasFrame =
      typeof videoWidth === "number" &&
      typeof videoHeight === "number" &&
      videoWidth > 0 &&
      videoHeight > 0;

    return {
      contentImage,
      durationSeconds,
      hasContentMedia: Boolean(contentImage || video),
      image: contentImage || authorImage,
      images,
      imageTags,
      isSensitive: false,
      kind: "video",
      video,
      ...(hasFrame ? { videoHeight, videoWidth } : {}),
      visibleContentImage
    };
  }

  if (postData?.asset?.type === "Audio") {
    return {
      contentImage,
      hasContentMedia: Boolean(contentImage),
      image: contentImage || authorImage,
      images,
      imageTags,
      isSensitive: false,
      kind: "audio",
      visibleContentImage
    };
  }

  if (images.length > 0) {
    return {
      contentImage,
      hasContentMedia: true,
      image: images[0],
      images,
      imageTags,
      isSensitive: false,
      kind: "image",
      visibleContentImage
    };
  }

  return {
    hasContentMedia: false,
    image: authorImage,
    images: [],
    imageTags: [],
    isSensitive: false,
    kind: "text"
  };
};

export const resolveProfileOgPresentation = (account: {
  metadata?: {
    coverPicture?: string | null;
    picture?: string | null;
  } | null;
}): { image: string; twitterCard: "summary" | "summary_large_image" } => {
  const cover = account.metadata?.coverPicture?.trim();
  if (cover) {
    const image = buildOgImageUrl(cover, "tr:w-1200,h-630,q-100");
    if (image !== DEFAULT_OG_IMAGE) {
      return { image, twitterCard: "summary_large_image" };
    }
  }

  return {
    image: resolveAccountOgImage(account),
    twitterCard: "summary"
  };
};

export const resolveAccountOgImage = (account: {
  metadata?: {
    picture?: string | null;
  } | null;
}): string => getAvatar(account, TRANSFORMS.EXPANDED_AVATAR);

export const resolveGroupOgImage = (
  coverPicture?: string | null,
  icon?: string | null
): string => {
  if (coverPicture?.trim()) {
    return buildOgImageUrl(coverPicture, "tr:w-1200,h-630,q-100");
  }

  if (icon?.trim()) {
    return getAvatar({ metadata: { icon } }, TRANSFORMS.AVATAR_BIG);
  }

  return DEFAULT_OG_IMAGE;
};
