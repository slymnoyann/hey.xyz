import { useLayoutEffect, useMemo } from "react";
import { DEFAULT_OG_IMAGE, HEY_OG_LOGO_URL } from "@/data/constants";
import { formatDocumentTitle } from "@/helpers/formatDocumentTitle";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import {
  buildCanonicalUrl,
  buildLlmsTxtUrl,
  buildMarkdownAlternateUrl,
  hasMarkdownAlternate,
  type OgImageTag,
  truncateTwitterImageAlt
} from "@/helpers/seo/buildPageMeta";
import {
  buildHreflangAlternates,
  buildHtmlLang,
  buildOgLocaleAlternates,
  OG_LOCALE_BY_LOCALE
} from "@/helpers/seo/hreflang";
import { useLocale } from "@/hooks/useLocale";

export type OgType = "website" | "article" | "profile";

export interface TwitterLabelValue {
  label: string;
  value: string;
}

interface MetaTagsProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogType?: OgType;
  ogImage?: string;
  ogImages?: string[];
  ogImageTags?: OgImageTag[];
  ogVideo?: string;
  ogVideoWidth?: number;
  ogVideoHeight?: number;
  /** Embeddable player URL (twitter:player). Do not pass a raw media file. */
  twitterPlayer?: string;
  twitterPlayerWidth?: number;
  twitterPlayerHeight?: number;
  twitterCard?: "summary" | "summary_large_image";
  twitterLabels?: TwitterLabelValue[];
  articlePublishedTime?: string;
  articleModifiedTime?: string;
  articleTags?: string[];
  profileUsername?: string;
  oembedUrl?: string;
  rssUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const MANAGED_ATTR = "data-hey-head";
const TWITTER_SITE = "@heydotxyz";

interface HeadTagSpec {
  attrs: Record<string, string>;
  tag: "link" | "meta" | "script";
  text?: string;
}

/**
 * Selectors for the SEO tags this component owns. Static duplicates baked
 * into index.html (og:*, twitter:*, description) are removed on first apply
 * so crawlers rendering JS never see conflicting values.
 */
const OWNED_STATIC_SELECTORS = [
  'meta[name="description"]',
  'meta[name="robots"]',
  'meta[property^="og:"]',
  'meta[name^="twitter:"]',
  'meta[property^="article:"]',
  'meta[property="profile:username"]',
  'link[rel="canonical"]',
  'link[rel="describedby"]',
  'link[rel="alternate"][type="text/markdown"]',
  'link[rel="alternate"][hreflang]',
  'link[rel="alternate"][type="application/json+oembed"]',
  'link[rel="alternate"][type="application/rss+xml"]'
].join(",");

/**
 * Last head payload written by `applyHeadTags`. Pages re-render several times
 * while loading (query → comments → stats) and the specs memo gets new array
 * references each time, so the layout effect used to remove and re-insert
 * ~50 head nodes on every render. Identical payloads are now skipped.
 */
let lastAppliedHeadSignature: string | null = null;

const applyHeadTags = (
  specs: HeadTagSpec[],
  options: { replaceSsrJsonLd: boolean }
) => {
  const signature = JSON.stringify([specs, options.replaceSsrJsonLd]);

  if (
    signature === lastAppliedHeadSignature &&
    document.head.querySelector(`[${MANAGED_ATTR}]`)
  ) {
    return;
  }

  lastAppliedHeadSignature = signature;
  const head = document.head;

  for (const staleTag of head.querySelectorAll(`[${MANAGED_ATTR}]`)) {
    staleTag.remove();
  }

  for (const script of head.querySelectorAll(
    'script[type="application/ld+json"]'
  )) {
    const isSsr = script.getAttribute("data-hey-schema") === "ssr";

    if (isSsr && !options.replaceSsrJsonLd) {
      // Keep server JSON-LD when the client has no replacement (no duplicate).
      continue;
    }

    script.remove();
  }

  for (const staticTag of head.querySelectorAll(OWNED_STATIC_SELECTORS)) {
    if (!staticTag.hasAttribute(MANAGED_ATTR)) {
      staticTag.remove();
    }
  }

  const fragment = document.createDocumentFragment();

  for (const spec of specs) {
    const element = document.createElement(spec.tag);

    for (const [attribute, value] of Object.entries(spec.attrs)) {
      element.setAttribute(attribute, value);
    }

    if (spec.text != null) {
      element.textContent = spec.text;
    }

    element.setAttribute(MANAGED_ATTR, "true");
    fragment.appendChild(element);
  }

  head.appendChild(fragment);
};

const MetaTags = ({
  title,
  description,
  canonicalPath,
  ogType = "website",
  ogImage = DEFAULT_OG_IMAGE,
  ogImages,
  ogImageTags,
  ogVideo,
  ogVideoWidth,
  ogVideoHeight,
  twitterPlayer,
  twitterPlayerWidth,
  twitterPlayerHeight,
  twitterCard = "summary_large_image",
  twitterLabels,
  articlePublishedTime,
  articleModifiedTime,
  articleTags,
  profileUsername,
  oembedUrl,
  rssUrl,
  noIndex = false,
  noFollow = false,
  jsonLd
}: MetaTagsProps) => {
  const { locale, t } = useLocale();
  const resolvedTitle = sanitizeUnpairedSurrogates(
    title ?? t("common.meta.defaultTitle")
  );
  const resolvedDescription = sanitizeUnpairedSurrogates(
    description ?? t("common.meta.defaultDescription")
  );
  const canonicalUrl = canonicalPath
    ? buildCanonicalUrl(canonicalPath)
    : undefined;
  const primaryImage = ogImages?.[0] || ogImage || DEFAULT_OG_IMAGE;
  const extraImages = (ogImages ?? []).filter(
    (image, index) => index > 0 && image && image !== primaryImage
  );

  const specs = useMemo(() => {
    const robotsParts = [
      noIndex ? "noindex" : "index",
      // noindex keeps `follow` unless a page asks otherwise: its links still
      // lead crawlers to the pages that are indexed.
      noFollow ? "nofollow" : "follow"
    ];
    if (!noIndex) {
      robotsParts.push(
        "max-image-preview:large",
        "max-video-preview:-1",
        "max-snippet:-1"
      );
    }
    const robots = robotsParts.join(",");
    const jsonLdPayload = jsonLd
      ? Array.isArray(jsonLd)
        ? jsonLd
        : [jsonLd]
      : [];
    const hreflangAlternates = canonicalPath
      ? buildHreflangAlternates(canonicalPath)
      : [];
    const ogLocale = OG_LOCALE_BY_LOCALE[locale];
    const ogLocaleAlternates = buildOgLocaleAlternates(locale);

    const nextSpecs: HeadTagSpec[] = [
      {
        attrs: { content: resolvedDescription, name: "description" },
        tag: "meta"
      },
      { attrs: { content: robots, name: "robots" }, tag: "meta" },
      { attrs: { content: ogType, property: "og:type" }, tag: "meta" },
      { attrs: { content: resolvedTitle, property: "og:title" }, tag: "meta" },
      {
        attrs: { content: resolvedDescription, property: "og:description" },
        tag: "meta"
      },
      { attrs: { content: primaryImage, property: "og:image" }, tag: "meta" },
      { attrs: { content: "Hey", property: "og:site_name" }, tag: "meta" },
      { attrs: { content: HEY_OG_LOGO_URL, property: "og:logo" }, tag: "meta" },
      { attrs: { content: ogLocale, property: "og:locale" }, tag: "meta" },
      ...ogLocaleAlternates.map(
        (alternateLocale): HeadTagSpec => ({
          attrs: { content: alternateLocale, property: "og:locale:alternate" },
          tag: "meta"
        })
      ),
      {
        attrs: { content: twitterCard, name: "twitter:card" },
        tag: "meta"
      },
      { attrs: { content: TWITTER_SITE, name: "twitter:site" }, tag: "meta" },
      { attrs: { content: resolvedTitle, name: "twitter:title" }, tag: "meta" },
      {
        attrs: { content: resolvedDescription, name: "twitter:description" },
        tag: "meta"
      },
      { attrs: { content: primaryImage, name: "twitter:image" }, tag: "meta" }
    ];

    const primaryTag = ogImageTags?.[0];
    const primaryAlt = primaryTag?.alt?.trim() ?? "";
    if (primaryAlt) {
      nextSpecs.push(
        {
          attrs: { content: primaryAlt, property: "og:image:alt" },
          tag: "meta"
        },
        {
          attrs: {
            content: truncateTwitterImageAlt(primaryAlt),
            name: "twitter:image:alt"
          },
          tag: "meta"
        }
      );
    }
    if (
      primaryTag?.width &&
      primaryTag.height &&
      primaryTag.width > 0 &&
      primaryTag.height > 0
    ) {
      nextSpecs.push(
        {
          attrs: {
            content: String(primaryTag.width),
            property: "og:image:width"
          },
          tag: "meta"
        },
        {
          attrs: {
            content: String(primaryTag.height),
            property: "og:image:height"
          },
          tag: "meta"
        }
      );
    }

    extraImages.forEach((image, index) => {
      const tag = ogImageTags?.[index + 1];
      const alt = tag?.alt?.trim() ?? "";
      nextSpecs.push(
        { attrs: { content: image, property: "og:image" }, tag: "meta" },
        { attrs: { content: image, name: "twitter:image" }, tag: "meta" }
      );
      if (alt) {
        nextSpecs.push(
          { attrs: { content: alt, property: "og:image:alt" }, tag: "meta" },
          {
            attrs: {
              content: truncateTwitterImageAlt(alt),
              name: "twitter:image:alt"
            },
            tag: "meta"
          }
        );
      }
      if (tag?.width && tag.height && tag.width > 0 && tag.height > 0) {
        nextSpecs.push(
          {
            attrs: { content: String(tag.width), property: "og:image:width" },
            tag: "meta"
          },
          {
            attrs: { content: String(tag.height), property: "og:image:height" },
            tag: "meta"
          }
        );
      }
    });

    if (profileUsername) {
      nextSpecs.push({
        attrs: { content: profileUsername, property: "profile:username" },
        tag: "meta"
      });
    }

    if (articlePublishedTime) {
      nextSpecs.push({
        attrs: {
          content: articlePublishedTime,
          property: "article:published_time"
        },
        tag: "meta"
      });
    }

    if (articleModifiedTime) {
      nextSpecs.push({
        attrs: {
          content: articleModifiedTime,
          property: "article:modified_time"
        },
        tag: "meta"
      });
    }

    for (const tag of articleTags ?? []) {
      const trimmed = tag.trim();
      if (!trimmed) {
        continue;
      }

      nextSpecs.push({
        attrs: { content: trimmed, property: "article:tag" },
        tag: "meta"
      });
    }

    (twitterLabels ?? []).slice(0, 4).forEach((entry, index) => {
      const slot = index + 1;
      nextSpecs.push(
        {
          attrs: { content: entry.label, name: `twitter:label${slot}` },
          tag: "meta"
        },
        {
          attrs: { content: entry.value, name: `twitter:value${slot}` },
          tag: "meta"
        }
      );
    });

    if (ogVideo) {
      nextSpecs.push(
        { attrs: { content: ogVideo, property: "og:video" }, tag: "meta" },
        {
          attrs: { content: ogVideo, property: "og:video:secure_url" },
          tag: "meta"
        },
        {
          attrs: { content: "video/mp4", property: "og:video:type" },
          tag: "meta"
        }
      );
      if (
        ogVideoWidth &&
        ogVideoHeight &&
        ogVideoWidth > 0 &&
        ogVideoHeight > 0
      ) {
        nextSpecs.push(
          {
            attrs: {
              content: String(ogVideoWidth),
              property: "og:video:width"
            },
            tag: "meta"
          },
          {
            attrs: {
              content: String(ogVideoHeight),
              property: "og:video:height"
            },
            tag: "meta"
          }
        );
      }
    }

    if (twitterPlayer) {
      nextSpecs.push({
        attrs: { content: twitterPlayer, name: "twitter:player" },
        tag: "meta"
      });
      if (
        twitterPlayerWidth &&
        twitterPlayerHeight &&
        twitterPlayerWidth > 0 &&
        twitterPlayerHeight > 0
      ) {
        nextSpecs.push(
          {
            attrs: {
              content: String(twitterPlayerWidth),
              name: "twitter:player:width"
            },
            tag: "meta"
          },
          {
            attrs: {
              content: String(twitterPlayerHeight),
              name: "twitter:player:height"
            },
            tag: "meta"
          }
        );
      }
    }

    if (canonicalUrl) {
      nextSpecs.push(
        { attrs: { href: canonicalUrl, rel: "canonical" }, tag: "link" },
        { attrs: { content: canonicalUrl, property: "og:url" }, tag: "meta" },
        { attrs: { content: canonicalUrl, name: "twitter:url" }, tag: "meta" }
      );
    }

    nextSpecs.push({
      attrs: { href: buildLlmsTxtUrl(), rel: "describedby" },
      tag: "link"
    });

    if (canonicalPath && hasMarkdownAlternate(canonicalPath)) {
      nextSpecs.push({
        attrs: {
          href: buildMarkdownAlternateUrl(canonicalPath),
          rel: "alternate",
          type: "text/markdown"
        },
        tag: "link"
      });
    }

    if (oembedUrl) {
      nextSpecs.push({
        attrs: {
          href: oembedUrl,
          rel: "alternate",
          type: "application/json+oembed"
        },
        tag: "link"
      });
    }

    if (rssUrl) {
      nextSpecs.push({
        attrs: {
          href: rssUrl,
          rel: "alternate",
          type: "application/rss+xml"
        },
        tag: "link"
      });
    }

    for (const alternate of hreflangAlternates) {
      nextSpecs.push({
        attrs: {
          href: alternate.href,
          hreflang: alternate.hreflang,
          rel: "alternate"
        },
        tag: "link"
      });
    }

    for (const schema of jsonLdPayload) {
      nextSpecs.push({
        attrs: { type: "application/ld+json" },
        tag: "script",
        text: JSON.stringify(schema, (_key, value) =>
          typeof value === "string" ? sanitizeUnpairedSurrogates(value) : value
        )
      });
    }

    return nextSpecs;
  }, [
    articleModifiedTime,
    articlePublishedTime,
    articleTags,
    canonicalPath,
    canonicalUrl,
    extraImages,
    jsonLd,
    ogImageTags,
    ogVideoHeight,
    ogVideoWidth,
    locale,
    noFollow,
    noIndex,
    oembedUrl,
    ogType,
    ogVideo,
    primaryImage,
    profileUsername,
    resolvedDescription,
    resolvedTitle,
    rssUrl,
    twitterCard,
    twitterLabels,
    twitterPlayer,
    twitterPlayerHeight,
    twitterPlayerWidth
  ]);

  useLayoutEffect(() => {
    document.title = formatDocumentTitle(resolvedTitle);
    document.documentElement.lang = buildHtmlLang(locale);
    const hasClientJsonLd = Boolean(
      jsonLd && (Array.isArray(jsonLd) ? jsonLd.length > 0 : true)
    );
    applyHeadTags(specs, { replaceSsrJsonLd: hasClientJsonLd });
  }, [jsonLd, locale, resolvedTitle, specs]);

  return null;
};

export default MetaTags;
