import {
  DEFAULT_AVATAR,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  TRANSFORMS
} from "@/data/constants";
import { Regex } from "@/data/regex";
import { getMetadataContentWarning } from "@/helpers/contentWarning";
import {
  readPostMetadataTags,
  resolvePostSeoKeywords
} from "@/helpers/extractHashtagsFromContent";
import getAccount from "@/helpers/getAccount";
import getAccountAttribute from "@/helpers/getAccountAttribute";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import { getGroupPath } from "@/helpers/groupSlugs";
import imageKit from "@/helpers/imageKit";
import isPostEmbeddable from "@/helpers/isPostEmbeddable";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { postHasPollAction } from "@/helpers/pollActionDetect";
import { isCommentPost, isRepost } from "@/helpers/postHelpers";
import { mentionLocalSlug } from "@/helpers/resolvePostMentionLookup";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import {
  breadcrumbListId,
  buildPostBreadcrumbTrail,
  buildSimpleBreadcrumbTrail,
  toBreadcrumbListElement
} from "@/helpers/seo/buildBreadcrumbTrail";
import {
  buildCanonicalUrl,
  buildPostVideoEmbedUrl,
  type PostOgMedia
} from "@/helpers/seo/buildPageMeta";
import {
  buildImageCreditText,
  buildImageLicenseUrl
} from "@/helpers/seo/visibleContentImage";
import type {
  AccountFragment,
  AnyPostFragment,
  GroupFragment,
  Maybe,
  MetadataAttributeFragment,
  PostFragment,
  PostMentionFragment
} from "@/indexer/generated";

const HEY_LOGO_URL = `${SITE_URL}/logo.png`;

const HEY_ORGANIZATION = {
  "@id": `${SITE_URL}/#organization`,
  "@type": "Organization",
  logo: {
    "@type": "ImageObject",
    url: HEY_LOGO_URL
  },
  name: "Hey",
  url: SITE_URL
} as const;

export const compactJsonLd = <T>(value: T): T => {
  if (typeof value === "string") {
    return sanitizeUnpairedSurrogates(value) as T;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => compactJsonLd(item))
      .filter((item) => item !== undefined && item !== null) as T;
  }

  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};

    for (const [key, entry] of Object.entries(value)) {
      if (entry === undefined || entry === null || entry === "") {
        continue;
      }

      const compacted = compactJsonLd(entry);

      if (
        compacted === undefined ||
        compacted === null ||
        compacted === "" ||
        (Array.isArray(compacted) && compacted.length === 0) ||
        (typeof compacted === "object" &&
          !Array.isArray(compacted) &&
          Object.keys(compacted as object).length === 0)
      ) {
        continue;
      }

      next[key] = compacted;
    }

    return next as T;
  }

  return value;
};

const isUsableImageUrl = (url?: string | null): url is string => {
  if (!url?.trim()) {
    return false;
  }

  if (url === DEFAULT_OG_IMAGE || url === DEFAULT_AVATAR) {
    return false;
  }

  return /^https?:\/\//.test(url);
};

const toIsoDate = (value?: string | null): string | undefined => {
  if (!value?.trim()) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const resolvePostSlug = (
  post?: { slug?: string | null } | null
): string | undefined => {
  const slug = post?.slug?.toString().trim();
  return slug || undefined;
};

interface PostGroupSeoInfo {
  address: string;
  name: string;
  url: string;
}

const resolvePostGroupSeoInfo = (
  post: PostFragment
): PostGroupSeoInfo | undefined => {
  const group = post.feed?.group;
  const address = group?.address?.toString().trim();

  if (!address || !/^0x[a-fA-F0-9]{40}$/i.test(address)) {
    return undefined;
  }

  const name = group?.metadata?.name?.trim() || "Community";

  return {
    address,
    name,
    url: buildCanonicalUrl(getGroupPath(address))
  };
};

/**
 * Reference another post without emitting a SocialMediaPosting/Comment entity.
 * Google validates every SocialMediaPosting for author + datePublished; stub
 * nodes without those fields make the whole rich result invalid.
 */
const buildReferencedPostNode = (slug: string) => {
  const url = buildCanonicalUrl(`/posts/${slug}`);

  return {
    "@id": `${url}#post`,
    "@type": "WebPage",
    url
  };
};

const X_HANDLE_REGEX = /^[\w]{1,15}$/;
const NON_HTTP_SCHEME_REGEX = /^[a-z][a-z\d+.-]*:/i;

const isPublicHttpHostname = (hostname: string): boolean => {
  if (!hostname || hostname.includes("..")) {
    return false;
  }

  if (hostname.startsWith(".") || hostname.endsWith(".")) {
    return false;
  }

  if (!hostname.includes(".")) {
    return false;
  }

  return true;
};

const toAbsoluteHttpUrl = (value: string): string | undefined => {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return undefined;
  }

  if (NON_HTTP_SCHEME_REGEX.test(trimmed) && !/^https?:/i.test(trimmed)) {
    return undefined;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/\//, "")}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return undefined;
    }
    if (!isPublicHttpHostname(url.hostname)) {
      return undefined;
    }
    if (url.username || url.password) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
};

const resolveXProfileUrl = (raw: string): string | undefined => {
  const trimmed = raw.trim().replace(/^@/, "");
  if (!trimmed) {
    return undefined;
  }

  const looksLikeXUrl =
    /^https?:\/\//i.test(trimmed) ||
    /^(www\.)?(x|twitter)\.com(\/|$)/i.test(trimmed);

  if (looksLikeXUrl) {
    const absolute = toAbsoluteHttpUrl(trimmed);
    if (!absolute) {
      return undefined;
    }

    try {
      const url = new URL(absolute);
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      if (host !== "x.com" && host !== "twitter.com") {
        return undefined;
      }

      const handle = url.pathname
        .split("/")
        .filter(Boolean)[0]
        ?.replace(/^@/, "");
      if (!handle || !X_HANDLE_REGEX.test(handle)) {
        return undefined;
      }

      return `https://x.com/${handle}`;
    } catch {
      return undefined;
    }
  }

  if (!X_HANDLE_REGEX.test(trimmed)) {
    return undefined;
  }

  return `https://x.com/${trimmed}`;
};

export const resolveProfileSameAs = (
  attributes: Maybe<MetadataAttributeFragment[]> = []
): string[] => {
  const sameAs: string[] = [];
  const website = getAccountAttribute("website", attributes);
  const websiteUrl = website ? toAbsoluteHttpUrl(website) : undefined;
  if (websiteUrl) {
    sameAs.push(websiteUrl);
  }

  const xUrl = resolveXProfileUrl(getAccountAttribute("x", attributes));
  if (xUrl) {
    sameAs.push(xUrl);
  }

  return [...new Set(sameAs)];
};

interface FaqItem {
  answer: string;
  question: string;
}

interface HowToStepItem {
  name: string;
  text: string;
}

export const buildHomeJsonLd = () =>
  compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      HEY_ORGANIZATION,
      {
        "@id": `${SITE_URL}/#website`,
        "@type": "WebSite",
        description:
          "Hey is a decentralized social media app where users post, interact, and earn through social payments on a permissionless onchain social graph.",
        name: "Hey",
        publisher: { "@id": `${SITE_URL}/#organization` },
        url: SITE_URL
      }
    ]
  });

interface ProfileJsonLdStats {
  comments?: number | null;
  followers?: number | null;
  following?: number | null;
  posts?: number | null;
  quotes?: number | null;
  reactions?: number | null;
  reposts?: number | null;
}

interface PostInteractionStats {
  bookmarks?: number | null;
  comments?: number | null;
  quotes?: number | null;
  reposts?: number | null;
  upvotes?: number | null;
}

const asFiniteCount = (value?: number | null): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;

const buildInteractionCounter = (
  interactionType: string,
  count: number | undefined,
  name?: string
) => {
  if (count === undefined || count <= 0) {
    return undefined;
  }

  return {
    "@type": "InteractionCounter" as const,
    interactionType,
    name,
    userInteractionCount: count
  };
};

const buildPostInteractionStatistics = (
  stats?: PostInteractionStats | null
) => {
  if (!stats) {
    return undefined;
  }

  const shareParts = [stats.reposts, stats.quotes].filter(
    (count): count is number =>
      typeof count === "number" && Number.isFinite(count)
  );
  const shareCount =
    shareParts.length > 0
      ? shareParts.reduce((sum, count) => sum + count, 0)
      : undefined;
  const counters = [
    buildInteractionCounter(
      "https://schema.org/LikeAction",
      asFiniteCount(stats.upvotes)
    ),
    buildInteractionCounter(
      "https://schema.org/ShareAction",
      asFiniteCount(shareCount),
      "Shares"
    ),
    buildInteractionCounter(
      "https://schema.org/CommentAction",
      asFiniteCount(stats.comments)
    ),
    buildInteractionCounter(
      "https://schema.org/BookmarkAction",
      asFiniteCount(stats.bookmarks)
    )
  ].filter(Boolean);

  return counters.length > 0 ? counters : undefined;
};

const buildActionEntryPoint = (url: string) => ({
  "@type": "EntryPoint" as const,
  urlTemplate: url
});

const buildPostPotentialActions = (canonicalUrl: string, hasPoll = false) => {
  const target = buildActionEntryPoint(canonicalUrl);
  const actions = [
    {
      "@type": "CommentAction" as const,
      target
    },
    {
      "@type": "LikeAction" as const,
      target
    },
    {
      "@type": "ShareAction" as const,
      name: "Repost",
      target
    }
  ];

  if (!hasPoll) {
    return actions;
  }

  return [
    ...actions,
    {
      "@type": "VoteAction" as const,
      name: "Vote",
      target
    }
  ];
};

const MAX_POST_SEO_MENTIONS = 10;
const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/i;

const buildTopicSearchUrl = (tag: string) =>
  buildCanonicalUrl(`/search?q=${encodeURIComponent(`#${tag}`)}&type=posts`);

const buildPostAboutTerms = (keywords: string[]) =>
  keywords.map((tag) => ({
    "@type": "DefinedTerm" as const,
    name: `#${tag}`,
    url: buildTopicSearchUrl(tag)
  }));

const buildPostMentions = (
  mentions?: readonly PostMentionFragment[] | null
) => {
  if (!mentions?.length) {
    return undefined;
  }

  const nodes: Array<{
    "@type": "Organization" | "Person";
    identifier?: string;
    name: string;
    url: string;
  }> = [];
  const seen = new Set<string>();

  for (const mention of mentions) {
    if (nodes.length >= MAX_POST_SEO_MENTIONS) {
      break;
    }

    if (mention.__typename === "GroupMention") {
      const fromAddress = mention.replace.from.replace(/^[#@]/, "");
      const address = String(mention.group ?? fromAddress).trim();
      if (!EVM_ADDRESS_REGEX.test(address)) {
        continue;
      }

      const key = `g:${address.toLowerCase()}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      nodes.push({
        "@type": "Organization",
        identifier: address,
        name: mention.replace.to || address,
        url: buildCanonicalUrl(getGroupPath(address))
      });
      continue;
    }

    if (mention.__typename !== "AccountMention" && !("account" in mention)) {
      continue;
    }

    const handle = mentionLocalSlug(mention.replace.from);
    if (!handle || !Regex.username.test(handle)) {
      continue;
    }

    const key = `a:${handle}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    const address = String(mention.account ?? "").trim();
    nodes.push({
      "@type": "Person",
      identifier: EVM_ADDRESS_REGEX.test(address) ? address : undefined,
      name: `@${handle}`,
      url: buildCanonicalUrl(`/u/${handle}`)
    });
  }

  return nodes.length > 0 ? nodes : undefined;
};

const resolvePostingSeoFields = (
  metadata: unknown,
  content?: string | null,
  mentions?: readonly PostMentionFragment[] | null
) => {
  const keywords = resolvePostSeoKeywords(
    readPostMetadataTags(metadata),
    content
  );

  return {
    about: keywords.length > 0 ? buildPostAboutTerms(keywords) : undefined,
    keywords: keywords.length > 0 ? keywords : undefined,
    mentions: buildPostMentions(mentions)
  };
};

interface ProfileJsonLdExtras {
  isVerified?: boolean;
  posts?: AnyPostFragment[];
}

const PROFILE_FEED_POST_LIMIT = 10;
const MAX_EMBEDDED_COMMENTS = 10;

const toIso8601Duration = (seconds: number): string | undefined => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }

  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `PT${hours}H${minutes}M${remainingSeconds}S`;
  }

  if (minutes > 0) {
    return `PT${minutes}M${remainingSeconds}S`;
  }

  return `PT${remainingSeconds}S`;
};

const buildVideoThumbnailUrl = (thumbnailUrl?: string): string | undefined => {
  if (!isUsableImageUrl(thumbnailUrl)) {
    return undefined;
  }

  return thumbnailUrl;
};

const buildVideoObject = ({
  contentUrl,
  description,
  durationSeconds,
  embedUrl,
  height,
  id,
  name,
  thumbnailUrl,
  uploadDate,
  width
}: {
  contentUrl: string;
  description?: string;
  durationSeconds?: number;
  embedUrl?: string;
  height?: number;
  id?: string;
  name: string;
  thumbnailUrl?: string;
  uploadDate?: string;
  width?: number;
}) => {
  if (!uploadDate) {
    return undefined;
  }

  const thumbnail = buildVideoThumbnailUrl(thumbnailUrl);
  if (!thumbnail) {
    return undefined;
  }

  return compactJsonLd({
    "@id": id,
    "@type": "VideoObject",
    contentUrl,
    description: description || name,
    duration: durationSeconds ? toIso8601Duration(durationSeconds) : undefined,
    embedUrl,
    height: width && height && width > 0 && height > 0 ? height : undefined,
    name,
    thumbnailUrl: thumbnail,
    uploadDate,
    width: width && height && width > 0 && height > 0 ? width : undefined
  });
};

const HEY_WEBSITE = {
  "@id": `${SITE_URL}/#website`,
  "@type": "WebSite",
  name: "Hey",
  publisher: { "@id": `${SITE_URL}/#organization` },
  url: SITE_URL
} as const;

interface ImageAttribution {
  name: string;
  personId?: string;
  url?: string;
  username?: string;
}

const buildAttributedImageObject = (
  imageUrl: string,
  attribution: ImageAttribution
) => {
  const creditText = buildImageCreditText(
    attribution.name,
    attribution.username
  );

  return compactJsonLd({
    "@type": "ImageObject",
    contentUrl: imageUrl,
    copyrightNotice: attribution.name,
    creator: {
      "@id": attribution.personId,
      "@type": "Person",
      name: attribution.name,
      url: attribution.url
    },
    creditText,
    license: buildImageLicenseUrl(),
    url: imageUrl
  });
};

const buildPersonImageObject = (imageUrl?: string) => {
  if (!isUsableImageUrl(imageUrl)) {
    return undefined;
  }

  return {
    "@type": "ImageObject",
    contentUrl: imageUrl,
    url: imageUrl
  };
};

interface ProfileFeedAuthor {
  name: string;
  personId: string;
  username: string;
}

/**
 * Google requires author (+ name), datePublished, and text|image|video on every
 * SocialMediaPosting in the graph. Reposts must not copy original text onto a
 * node whose author is the profile owner — model the share as ShareAction.
 */
const buildProfileAuthorNode = (author: ProfileFeedAuthor) => ({
  "@id": author.personId,
  "@type": "Person",
  alternateName: author.username,
  name: author.name
});

const toJsonLdIdRef = (node: { "@id"?: unknown } | undefined) => {
  if (typeof node?.["@id"] !== "string" || node["@id"] === "") {
    return undefined;
  }

  return { "@id": node["@id"] };
};

const resolveSocialMediaPostingText = (
  plainContent: string,
  username: string,
  hasImageOrVideo: boolean
): string | undefined => {
  if (plainContent) {
    return plainContent;
  }

  if (hasImageOrVideo) {
    return undefined;
  }

  return `Post by ${username}`;
};

const buildProfilePostNode = (
  post: AnyPostFragment,
  profileAuthor: ProfileFeedAuthor
) => {
  if (isRepost(post)) {
    const original = post.repostOf;
    if (
      !original ||
      original.isDeleted ||
      !isPostEmbeddable(original) ||
      getMetadataContentWarning(original.metadata)
    ) {
      return undefined;
    }

    const originalSlug = resolvePostSlug(original);
    if (!originalSlug) {
      return undefined;
    }

    const originalUrl = buildCanonicalUrl(`/posts/${originalSlug}`);
    const originalAuthor = getAccount(original.author);
    const originalAuthorUrl = buildCanonicalUrl(originalAuthor.link);
    const originalContent = getPostData(original.metadata)?.content
      ? markdownToPlainText(getPostData(original.metadata)?.content ?? "")
      : "";
    const datePublished = toIsoDate(original.timestamp);
    const repostDate = toIsoDate(post.timestamp);
    if (!datePublished || !repostDate) {
      return undefined;
    }

    const stats = "stats" in original ? original.stats : undefined;
    const originalText = resolveSocialMediaPostingText(
      originalContent,
      originalAuthor.username,
      false
    );
    const originalSeo = resolvePostingSeoFields(
      original.metadata,
      getPostData(original.metadata)?.content,
      "mentions" in original ? original.mentions : undefined
    );

    return compactJsonLd({
      "@id": `${originalUrl}#repost-${post.id}`,
      "@type": "ShareAction",
      agent: buildProfileAuthorNode(profileAuthor),
      name: "Repost",
      object: {
        "@id": `${originalUrl}#post`,
        "@type": "SocialMediaPosting",
        about: originalSeo.about,
        author: {
          "@id": `${originalAuthorUrl}#person`,
          "@type": "Person",
          alternateName: originalAuthor.username,
          name: originalAuthor.name,
          url: originalAuthorUrl
        },
        commentCount: asFiniteCount(stats?.comments),
        datePublished,
        identifier: original.id,
        interactionStatistic: buildPostInteractionStatistics(stats),
        keywords: originalSeo.keywords,
        mentions: originalSeo.mentions,
        text: originalText,
        url: originalUrl
      },
      startTime: repostDate
    });
  }

  if (
    post.__typename !== "Post" ||
    post.isDeleted ||
    !isPostEmbeddable(post) ||
    getMetadataContentWarning(post.metadata)
  ) {
    return undefined;
  }

  const slug = resolvePostSlug(post);
  if (!slug) {
    return undefined;
  }

  const url = buildCanonicalUrl(`/posts/${slug}`);
  const postData = getPostData(post.metadata);
  const plainContent = postData?.content
    ? markdownToPlainText(postData.content)
    : "";
  const datePublished = toIsoDate(post.timestamp);
  if (!datePublished) {
    return undefined;
  }

  const stats = post.stats;
  const quoteSlug = resolvePostSlug(post.quoteOf);
  const rawImageUri =
    postData?.asset?.type === "Image" && isUsableImageUrl(postData.asset.uri)
      ? postData.asset.uri
      : postData?.attachments?.find(
          (item) => item.type === "Image" && isUsableImageUrl(item.uri)
        )?.uri;
  const sanitizedImage = rawImageUri ? sanitizeDStorageUrl(rawImageUri) : "";
  const imageUri =
    sanitizedImage && /^https?:\/\//.test(sanitizedImage)
      ? imageKit(sanitizedImage, "tr:w-1200,q-100")
      : undefined;
  const imageObject = imageUri
    ? {
        "@type": "ImageObject",
        contentUrl: imageUri,
        url: imageUri
      }
    : undefined;
  const text = resolveSocialMediaPostingText(
    plainContent,
    profileAuthor.username,
    Boolean(imageObject)
  );
  const postingSeo = resolvePostingSeoFields(
    post.metadata,
    postData?.content,
    post.mentions
  );

  return compactJsonLd({
    "@id": `${url}#post`,
    "@type": "SocialMediaPosting",
    about: postingSeo.about,
    author: buildProfileAuthorNode(profileAuthor),
    commentCount: asFiniteCount(stats?.comments),
    dateCreated: datePublished,
    datePublished,
    identifier: post.id,
    image: imageObject,
    interactionStatistic: buildPostInteractionStatistics(stats),
    keywords: postingSeo.keywords,
    mentions: postingSeo.mentions,
    sharedContent: quoteSlug
      ? {
          "@type": "WebPage",
          url: buildCanonicalUrl(`/posts/${quoteSlug}`)
        }
      : undefined,
    text,
    url
  });
};

export const buildMarketingPageJsonLd = (
  canonicalPath: string,
  name: string,
  description: string
) => {
  const canonicalUrl = buildCanonicalUrl(canonicalPath);

  return compactJsonLd({
    "@context": "https://schema.org",
    "@type": "WebPage",
    description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    name,
    url: canonicalUrl
  });
};

export const buildFaqPageJsonLd = (
  canonicalPath: string,
  name: string,
  description: string,
  faqs: FaqItem[]
) => {
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const questions = faqs
    .map((faq) => ({
      answer: faq.answer.trim(),
      question: faq.question.trim()
    }))
    .filter((faq) => faq.question && faq.answer);

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": canonicalUrl,
        "@type": "WebPage",
        description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        name,
        url: canonicalUrl
      },
      {
        "@type": "FAQPage",
        mainEntity: questions.map((faq) => ({
          "@type": "Question",
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer
          },
          name: faq.question
        })),
        url: canonicalUrl
      }
    ]
  });
};

export const buildHowToPageJsonLd = (
  canonicalPath: string,
  name: string,
  description: string,
  steps: HowToStepItem[]
) => {
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const howToSteps = steps
    .map((step) => ({
      name: step.name.trim(),
      text: step.text.trim()
    }))
    .filter((step) => step.name && step.text);

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": canonicalUrl,
        "@type": "WebPage",
        description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        name,
        url: canonicalUrl
      },
      {
        "@type": "HowTo",
        description,
        name,
        step: howToSteps.map((step, index) => ({
          "@type": "HowToStep",
          name: step.name,
          position: index + 1,
          text: step.text
        })),
        url: canonicalUrl
      }
    ]
  });
};

const buildEmbeddedCommentNodes = (comments: AnyPostFragment[] = []) => {
  const nodes: Array<Record<string, unknown>> = [];

  for (const comment of comments) {
    if (nodes.length >= MAX_EMBEDDED_COMMENTS) {
      break;
    }

    if (
      comment.__typename !== "Post" ||
      comment.isDeleted ||
      !isPostEmbeddable(comment) ||
      getMetadataContentWarning(comment.metadata)
    ) {
      continue;
    }

    const slug = resolvePostSlug(comment);
    const datePublished = toIsoDate(comment.timestamp);
    const accountInfo = getAccount(comment.author);
    const postData = getPostData(comment.metadata);
    const plainContent = postData?.content
      ? markdownToPlainText(postData.content)
      : postData?.title
        ? markdownToPlainText(postData.title)
        : "";

    if (!slug || !datePublished || !plainContent) {
      continue;
    }

    const url = buildCanonicalUrl(`/posts/${slug}`);
    const authorUrl = buildCanonicalUrl(accountInfo.link);
    const stats = "stats" in comment ? comment.stats : undefined;

    nodes.push(
      compactJsonLd({
        "@id": `${url}#post`,
        "@type": ["Comment", "SocialMediaPosting"] as const,
        author: {
          "@id": `${authorUrl}#person`,
          "@type": "Person",
          alternateName: accountInfo.username,
          name: accountInfo.name,
          url: authorUrl
        },
        commentCount: asFiniteCount(stats?.comments),
        dateCreated: datePublished,
        dateModified: datePublished,
        datePublished,
        identifier: comment.id,
        interactionStatistic: buildPostInteractionStatistics(stats),
        text: plainContent,
        url
      })
    );
  }

  return nodes.length > 0 ? nodes : undefined;
};

interface BuildPostJsonLdOptions {
  comments?: AnyPostFragment[];
}

const buildRepostShareAction = (post: AnyPostFragment, postingUrl: string) => {
  if (!isRepost(post) || !post.id) {
    return undefined;
  }

  const startTime = toIsoDate(post.timestamp);
  if (!startTime) {
    return undefined;
  }

  const reposter = getAccount(post.author);
  const reposterUrl = reposter.link
    ? buildCanonicalUrl(reposter.link)
    : undefined;

  return compactJsonLd({
    "@id": `${postingUrl}#repost-${post.id}`,
    "@type": "ShareAction",
    agent: {
      "@id": reposterUrl ? `${reposterUrl}#person` : undefined,
      "@type": "Person",
      alternateName: reposter.username,
      identifier: post.author?.address,
      name: reposter.name,
      url: reposterUrl
    },
    name: "Repost",
    object: { "@id": `${postingUrl}#post` },
    startTime
  });
};

interface CommentParentSource {
  commentOn?: CommentParentSource | null;
  isDeleted?: boolean | null;
  metadata?: unknown;
  rules?: {
    anyOf?: Array<{ address?: string | null; type: string }> | null;
    required?: Array<{ address?: string | null; type: string }> | null;
  } | null;
  slug?: string | null;
}

const commentParentIsHidden = (post: CommentParentSource): boolean =>
  !isPostEmbeddable(post) || Boolean(getMetadataContentWarning(post.metadata));

const buildCommentParentItem = (
  commentOn: CommentParentSource | null | undefined,
  depth = 0
):
  | {
      "@id": string;
      "@type": "WebPage";
      parentItem?: {
        "@id": string;
        "@type": "WebPage";
        url: string;
      };
      url: string;
    }
  | undefined => {
  if (depth >= 10 || !commentOn) {
    return undefined;
  }

  if (commentParentIsHidden(commentOn) || !commentOn.slug) {
    return buildCommentParentItem(commentOn.commentOn, depth + 1);
  }

  const url = buildCanonicalUrl(`/posts/${commentOn.slug}`);
  const parentItem = buildCommentParentItem(commentOn.commentOn, depth + 1);

  return {
    "@id": `${url}#post`,
    "@type": "WebPage",
    parentItem,
    url
  };
};

export const buildPostJsonLd = (
  post: AnyPostFragment,
  canonicalPath: string,
  media: PostOgMedia,
  options?: BuildPostJsonLdOptions
) => {
  const targetPost = isRepost(post) ? post.repostOf : post;
  const accountInfo = getAccount(targetPost.author);
  const postData = getPostData(targetPost.metadata);
  const plainContent = postData?.content
    ? markdownToPlainText(postData.content)
    : "";
  const pageUrl = buildCanonicalUrl(canonicalPath);
  const postingSlug = resolvePostSlug(targetPost);
  const postingPath = postingSlug ? `/posts/${postingSlug}` : canonicalPath;
  const postingUrl = buildCanonicalUrl(postingPath);
  const authorUrl = buildCanonicalUrl(accountInfo.link);
  const headline = plainContent
    ? truncatePlainTextForShare(plainContent, 110)
    : `Post by ${accountInfo.username}`;
  const datePublished = toIsoDate(targetPost.timestamp);
  if (!datePublished) {
    return compactJsonLd({
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: pageUrl
    });
  }
  const stats = "stats" in targetPost ? targetPost.stats : undefined;
  const contentImage = isUsableImageUrl(media.contentImage)
    ? media.contentImage
    : undefined;
  const hasText = Boolean(plainContent);
  const hasImage = Boolean(contentImage);
  const hasVideo = media.kind === "video" && Boolean(media.video);

  // Google requires at least one of text | image | video for SocialMediaPosting.
  const text =
    hasText || (!hasImage && !hasVideo)
      ? plainContent || headline
      : plainContent || undefined;

  const authorImage = getAvatar(targetPost.author, TRANSFORMS.AVATAR_BIG);
  const postRecord = targetPost as PostFragment;
  const quoteRecord = postRecord.quoteOf;
  const quoteSlug = resolvePostSlug(quoteRecord);
  const quoteHidden = Boolean(
    quoteRecord &&
      (!isPostEmbeddable(quoteRecord) ||
        getMetadataContentWarning(quoteRecord.metadata))
  );
  const commentOn = postRecord.commentOn;
  const commentSlug = resolvePostSlug(commentOn);
  const isComment = isCommentPost(postRecord) && Boolean(commentSlug);
  const isQuote = Boolean(quoteSlug) && !quoteHidden;
  const parentSlug = isQuote ? quoteSlug : isComment ? commentSlug : undefined;
  const parentNode = parentSlug
    ? buildReferencedPostNode(parentSlug)
    : undefined;
  const parentItem = isComment
    ? buildCommentParentItem(commentOn as CommentParentSource | null)
    : undefined;
  const sharingLink =
    !isQuote &&
    targetPost.metadata &&
    "sharingLink" in targetPost.metadata &&
    typeof targetPost.metadata.sharingLink === "string"
      ? targetPost.metadata.sharingLink.trim()
      : "";
  const linkShare = /^https?:\/\//i.test(sharingLink)
    ? { "@type": "WebPage" as const, url: sharingLink }
    : undefined;

  const videoObject =
    hasVideo && media.video
      ? buildVideoObject({
          contentUrl: media.video,
          description: text || headline,
          durationSeconds: media.durationSeconds,
          embedUrl: buildPostVideoEmbedUrl(postingSlug),
          height: media.videoHeight,
          id: `${postingUrl}#video`,
          name: headline,
          thumbnailUrl: contentImage || media.image,
          uploadDate: datePublished,
          width: media.videoWidth
        })
      : undefined;

  const interactionStatistic = buildPostInteractionStatistics(stats);

  const groupInfo = resolvePostGroupSeoInfo(postRecord);
  const postType = isComment
    ? (["Comment", "SocialMediaPosting"] as const)
    : groupInfo && !isQuote
      ? (["SocialMediaPosting", "DiscussionForumPosting"] as const)
      : "SocialMediaPosting";
  const rootSlug = resolvePostSlug(
    "root" in postRecord
      ? (postRecord.root as { slug?: string | null } | null | undefined)
      : null
  );
  const rootPartOfUrl =
    isComment && rootSlug && rootSlug !== postingSlug
      ? buildCanonicalUrl(`/posts/${rootSlug}`)
      : isComment && parentNode?.url
        ? parentNode.url
        : undefined;
  const isPartOfParts: Array<string | { "@id": string }> = [
    { "@id": `${SITE_URL}/#website` }
  ];
  if (groupInfo) {
    isPartOfParts.push({ "@id": `${groupInfo.url}#page` });
  }
  if (rootPartOfUrl) {
    isPartOfParts.push(rootPartOfUrl);
  }
  const isPartOf =
    isPartOfParts.length === 1 ? isPartOfParts[0] : isPartOfParts;
  const breadcrumbTrail = buildPostBreadcrumbTrail({
    authorLink: accountInfo.link,
    authorName: accountInfo.name,
    canonicalPath: postingPath,
    groupAddress: groupInfo?.address,
    groupName: groupInfo?.name,
    pageName: truncatePlainTextForShare(headline, 60)
  });
  const breadcrumbId = breadcrumbListId(pageUrl);
  const embeddedComments = buildEmbeddedCommentNodes(options?.comments);
  const repostShareAction = buildRepostShareAction(post, postingUrl);
  const postingSeo = resolvePostingSeoFields(
    targetPost.metadata,
    postData?.content,
    "mentions" in targetPost ? targetPost.mentions : undefined
  );

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${postingUrl}#post`,
        "@type": postType,
        about: postingSeo.about,
        author: {
          "@id": `${authorUrl}#person`,
          "@type": "Person",
          alternateName: accountInfo.username,
          identifier: targetPost.author.address,
          image: isUsableImageUrl(authorImage) ? authorImage : undefined,
          name: accountInfo.name,
          url: authorUrl
        },
        comment: embeddedComments,
        commentCount: asFiniteCount(stats?.comments),
        dateCreated: datePublished,
        dateModified: datePublished,
        datePublished,
        headline,
        identifier: targetPost.id,
        image: contentImage
          ? buildAttributedImageObject(contentImage, {
              name: accountInfo.name,
              personId: `${authorUrl}#person`,
              url: authorUrl,
              username: accountInfo.username
            })
          : undefined,
        interactionStatistic,
        isBasedOn: isQuote ? parentNode?.url : undefined,
        isPartOf,
        keywords: postingSeo.keywords,
        mentions: postingSeo.mentions,
        parentItem,
        potentialAction: buildPostPotentialActions(
          postingUrl,
          postHasPollAction(targetPost)
        ),
        sharedContent: isQuote ? parentNode : linkShare,
        text,
        thumbnailUrl: contentImage,
        url: postingUrl,
        video: videoObject
      },
      ...(repostShareAction ? [repostShareAction] : []),
      ...(groupInfo
        ? [
            {
              "@id": `${groupInfo.url}#group`,
              "@type": "Organization",
              name: groupInfo.name,
              url: groupInfo.url
            },
            {
              "@id": `${groupInfo.url}#page`,
              "@type": "CollectionPage",
              about: { "@id": `${groupInfo.url}#group` },
              name: groupInfo.name,
              url: groupInfo.url
            }
          ]
        : []),
      {
        "@id": breadcrumbId,
        "@type": "BreadcrumbList",
        itemListElement: toBreadcrumbListElement(breadcrumbTrail)
      },
      {
        "@id": pageUrl,
        "@type": "WebPage",
        breadcrumb: { "@id": breadcrumbId },
        mainEntity: { "@id": `${postingUrl}#post` },
        url: pageUrl,
        video: videoObject ? { "@id": `${postingUrl}#video` } : undefined
      }
    ]
  });
};

export const buildPostQuotesJsonLd = (
  post: AnyPostFragment,
  quotesCanonicalPath: string,
  media: PostOgMedia
) => {
  const targetPost = isRepost(post) ? post.repostOf : post;
  const accountInfo = getAccount(targetPost.author);
  const postData = getPostData(targetPost.metadata);
  const plainContent = postData?.content
    ? markdownToPlainText(postData.content)
    : "";
  const quotesUrl = buildCanonicalUrl(quotesCanonicalPath);
  const postSlug = resolvePostSlug(targetPost);
  const postPath = postSlug
    ? `/posts/${postSlug}`
    : quotesCanonicalPath.replace(/\/quotes\/?$/, "") || quotesCanonicalPath;
  const postUrl = buildCanonicalUrl(postPath);
  const authorUrl = buildCanonicalUrl(accountInfo.link);
  const headline = plainContent
    ? truncatePlainTextForShare(plainContent, 110)
    : `Post by ${accountInfo.username}`;
  const collectionName = `Quotes of ${accountInfo.username}`;
  const contentImage = isUsableImageUrl(media.contentImage)
    ? media.contentImage
    : undefined;
  const datePublished = toIsoDate(targetPost.timestamp);
  if (!datePublished) {
    return compactJsonLd({
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: quotesUrl
    });
  }
  const stats = "stats" in targetPost ? targetPost.stats : undefined;

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${postUrl}#post`,
        "@type": "SocialMediaPosting",
        author: {
          "@id": `${authorUrl}#person`,
          "@type": "Person",
          alternateName: accountInfo.username,
          name: accountInfo.name,
          url: authorUrl
        },
        commentCount: asFiniteCount(stats?.comments),
        datePublished,
        headline,
        image: contentImage
          ? buildAttributedImageObject(contentImage, {
              name: accountInfo.name,
              personId: `${authorUrl}#person`,
              url: authorUrl,
              username: accountInfo.username
            })
          : undefined,
        text: plainContent || headline,
        url: postUrl
      },
      {
        "@id": quotesUrl,
        "@type": "CollectionPage",
        about: { "@id": `${postUrl}#post` },
        breadcrumb: { "@id": breadcrumbListId(quotesUrl) },
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          name: collectionName,
          numberOfItems: stats?.quotes ?? undefined
        },
        name: collectionName,
        url: quotesUrl
      },
      {
        "@id": breadcrumbListId(quotesUrl),
        "@type": "BreadcrumbList",
        itemListElement: toBreadcrumbListElement([
          ...buildPostBreadcrumbTrail({
            authorLink: accountInfo.link,
            authorName: accountInfo.name,
            canonicalPath: postPath,
            pageName: truncatePlainTextForShare(headline, 60)
          }),
          {
            name: "Quotes",
            path: quotesCanonicalPath,
            url: quotesUrl
          }
        ])
      }
    ]
  });
};

export const buildProfileJsonLd = (
  account: AccountFragment,
  canonicalPath: string,
  personImageUrl?: string,
  stats?: ProfileJsonLdStats,
  extras?: ProfileJsonLdExtras
) => {
  const accountInfo = getAccount(account);
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const personId = `${canonicalUrl}#person`;
  const bio = account.metadata?.bio
    ? markdownToPlainText(account.metadata.bio)
    : undefined;
  const avatar = getAvatar(account, TRANSFORMS.AVATAR_BIG);
  const personImage = isUsableImageUrl(personImageUrl)
    ? personImageUrl
    : isUsableImageUrl(avatar)
      ? avatar
      : undefined;
  const createdAt = toIsoDate(account.createdAt);
  const feedPosts = extras?.posts ?? [];
  const dateModified = createdAt;
  const sameAs = resolveProfileSameAs(account.metadata?.attributes);
  const location = getAccountAttribute(
    "location",
    account.metadata?.attributes
  ).trim();
  const agentInteractionStatistic = [
    buildInteractionCounter(
      "https://schema.org/WriteAction",
      asFiniteCount(stats?.posts),
      "Posts"
    ),
    buildInteractionCounter(
      "https://schema.org/WriteAction",
      asFiniteCount(stats?.comments),
      "Comments"
    ),
    buildInteractionCounter(
      "https://schema.org/WriteAction",
      asFiniteCount(stats?.quotes),
      "Quotes"
    ),
    buildInteractionCounter(
      "https://schema.org/ShareAction",
      asFiniteCount(stats?.reposts),
      "Reposts"
    ),
    buildInteractionCounter(
      "https://schema.org/FollowAction",
      asFiniteCount(stats?.following) !== undefined
        ? sanitizeGraphFollowCount(stats?.following)
        : undefined,
      "Following"
    )
  ].filter(Boolean);
  const interactionStatistic = [
    buildInteractionCounter(
      "https://schema.org/FollowAction",
      asFiniteCount(stats?.followers) !== undefined
        ? sanitizeGraphFollowCount(stats?.followers)
        : undefined,
      "Followers"
    ),
    buildInteractionCounter(
      "https://schema.org/LikeAction",
      asFiniteCount(stats?.reactions),
      "Likes"
    )
  ].filter(Boolean);
  const feedNodes = feedPosts
    .slice(0, PROFILE_FEED_POST_LIMIT)
    .map((post) =>
      buildProfilePostNode(post, {
        name: accountInfo.name,
        personId,
        username: accountInfo.username
      })
    )
    .filter(Boolean);
  const authoredPostRefs = feedNodes
    .filter((node) => node?.["@type"] === "SocialMediaPosting")
    .map((node) => toJsonLdIdRef(node))
    .filter(Boolean);
  const collectionSize =
    typeof stats?.posts === "number"
      ? stats.posts
      : authoredPostRefs.length > 0
        ? authoredPostRefs.length
        : undefined;
  const ownsCollection =
    collectionSize != null || authoredPostRefs.length > 0
      ? {
          "@type": "Collection",
          about: bio || undefined,
          collectionSize,
          hasPart: authoredPostRefs.length > 0 ? authoredPostRefs : undefined,
          isPartOf: {
            "@type": "WebPage",
            url: canonicalUrl
          },
          name: "Posts"
        }
      : undefined;

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      HEY_ORGANIZATION,
      HEY_WEBSITE,
      {
        "@id": `${canonicalUrl}#profilepage`,
        "@type": "ProfilePage",
        breadcrumb: {
          "@id": breadcrumbListId(canonicalUrl),
          "@type": "BreadcrumbList",
          itemListElement: toBreadcrumbListElement(
            buildSimpleBreadcrumbTrail(accountInfo.name, canonicalPath)
          )
        },
        dateCreated: createdAt,
        dateModified,
        hasPart: feedNodes.length > 0 ? feedNodes : undefined,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@id": personId,
          "@type": "Person",
          additionalName: accountInfo.username,
          agentInteractionStatistic:
            agentInteractionStatistic.length > 0
              ? agentInteractionStatistic
              : undefined,
          alternateName: accountInfo.username,
          description: bio || undefined,
          disambiguatingDescription: extras?.isVerified
            ? "verified"
            : undefined,
          homeLocation: location
            ? {
                "@type": "Place",
                name: location
              }
            : undefined,
          identifier: account.address,
          image: buildPersonImageObject(personImage),
          interactionStatistic:
            interactionStatistic.length > 0 ? interactionStatistic : undefined,
          name: accountInfo.name,
          owns: ownsCollection,
          reviewedBy: extras?.isVerified
            ? {
                "@id": `${SITE_URL}/#organization`,
                "@type": "Organization",
                name: "Hey",
                url: SITE_URL
              }
            : undefined,
          sameAs: sameAs.length > 0 ? sameAs : undefined,
          url: canonicalUrl
        },
        potentialAction: {
          "@type": "FollowAction",
          target: canonicalUrl
        },
        publisher: { "@id": `${SITE_URL}/#organization` },
        url: canonicalUrl
      }
    ]
  });
};

const GROUP_HUB_POST_LIMIT = 10;

interface GroupJsonLdExtras {
  members?: number | null;
  posts?: AnyPostFragment[];
}

const buildGroupHubPostEntry = (post: AnyPostFragment) => {
  const target = isRepost(post) ? post.repostOf : post;
  if (
    !target ||
    target.isDeleted ||
    !isPostEmbeddable(target) ||
    getMetadataContentWarning(target.metadata)
  ) {
    return undefined;
  }

  const slug = resolvePostSlug(target);
  if (!slug) {
    return undefined;
  }

  const url = buildCanonicalUrl(`/posts/${slug}`);
  const author = getAccount(target.author);
  const plainContent = getPostData(target.metadata)?.content
    ? markdownToPlainText(getPostData(target.metadata)?.content ?? "")
    : "";
  const datePublished = toIsoDate(target.timestamp);
  if (!datePublished) {
    return undefined;
  }

  const label =
    truncatePlainTextForShare(plainContent, 80) || `Post by ${author.username}`;

  return {
    label,
    listItem: {
      "@type": "ListItem" as const,
      name: label,
      url
    }
  };
};

export const buildGroupJsonLd = (
  group: GroupFragment,
  canonicalPath: string,
  imageUrl?: string,
  extras?: GroupJsonLdExtras
) => {
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const groupId = `${canonicalUrl}#group`;
  const description = group.metadata?.description
    ? markdownToPlainText(group.metadata.description)
    : undefined;
  const logo = group.metadata?.icon
    ? getAvatar(group, TRANSFORMS.AVATAR_BIG)
    : undefined;
  const name = group.metadata?.name || "Hey Community";
  const members =
    typeof extras?.members === "number" ? extras.members : undefined;
  const createdAt = toIsoDate(group.timestamp);

  const hubEntries = (extras?.posts ?? [])
    .slice(0, GROUP_HUB_POST_LIMIT)
    .map((post) => buildGroupHubPostEntry(post))
    .filter(Boolean) as NonNullable<
    ReturnType<typeof buildGroupHubPostEntry>
  >[];

  const listElements = hubEntries.map((entry, index) => ({
    ...entry.listItem,
    position: index + 1
  }));

  const itemList =
    listElements.length > 0
      ? {
          "@type": "ItemList",
          itemListElement: listElements,
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          name: "Recent posts",
          numberOfItems: listElements.length
        }
      : undefined;

  return compactJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      HEY_ORGANIZATION,
      HEY_WEBSITE,
      {
        "@id": groupId,
        "@type": "Organization",
        description: description || undefined,
        image: isUsableImageUrl(imageUrl) ? imageUrl : undefined,
        interactionStatistic:
          typeof members === "number"
            ? {
                "@type": "InteractionCounter",
                interactionType: "https://schema.org/JoinAction",
                name: "Members",
                userInteractionCount: members
              }
            : undefined,
        logo: isUsableImageUrl(logo) ? logo : undefined,
        name,
        url: canonicalUrl
      },
      {
        "@id": `${canonicalUrl}#page`,
        "@type": "CollectionPage",
        about: { "@id": groupId },
        breadcrumb: {
          "@id": breadcrumbListId(canonicalUrl),
          "@type": "BreadcrumbList",
          itemListElement: toBreadcrumbListElement(
            buildSimpleBreadcrumbTrail(name, canonicalPath)
          )
        },
        dateCreated: createdAt,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: itemList,
        name,
        url: canonicalUrl
      }
    ]
  });
};
