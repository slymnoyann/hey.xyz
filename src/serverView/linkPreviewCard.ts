/**
 * LinkPreviewCard with a cover, for the server view: a card the server already
 * holds is on screen from the first frame, so the post does not grow when React
 * takes over. Every other kind (a player, no cover, not known yet) is left to
 * React. linkPreviewCard.test.tsx compares the markup with the component's.
 *
 * Classes used here must also be in script/serverView/linkPreviewCard.html, or
 * the layer's stylesheet will not carry their rules.
 */
import {
  FEED_LINK_PREVIEW_RICH_COVER_CLASS,
  FEED_LINK_PREVIEW_RICH_COVER_IMAGE_CLASS,
  FEED_LINK_PREVIEW_RICH_FRAME_CLASS
} from "@/data/constants";
import { POST_OG_DESCRIPTION_MAX } from "@/helpers/buildPostDocumentTitle";
import { parseEmbedPlayerFromUrl } from "@/helpers/embedPlayer";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { isRedundantLinkPreviewDescription } from "@/helpers/isRedundantLinkPreviewDescription";
import type { LinkUnfurlPayload } from "@/helpers/linkUnfurl";
import { truncatePlainTextForShare } from "@/helpers/markdownToPlainText";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

export const linkPreviewCardHtml = (
  url: string,
  preview: LinkUnfurlPayload | null | undefined,
  { hostname, priority }: { hostname: string; priority: boolean }
): string | null => {
  const raw = url.trim();
  const href = sanitizeHttpUrl(raw.includes("://") ? raw : `https://${raw}`);
  const parts = href ? getExternalLinkDisplayParts(href) : null;
  const title = preview?.title?.trim();
  const cover = sanitizeHttpUrl(preview?.thumbnail_url?.trim() ?? "");

  if (
    !href ||
    !parts ||
    !title ||
    !cover ||
    /\bvideo\b/i.test(title) ||
    parseEmbedPlayerFromUrl(href, hostname)
  ) {
    return null;
  }

  const clipped = preview?.description?.trim()
    ? truncatePlainTextForShare(
        preview.description.trim(),
        POST_OG_DESCRIPTION_MAX
      )
    : "";
  const description =
    clipped && !isRedundantLinkPreviewDescription(title, clipped)
      ? clipped
      : "";
  const source = preview?.provider_name?.trim() || parts.hostname;
  const src = escapeHtml(cover);
  const favicon = escapeHtml(
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parts.hostname)}&sz=32`
  );

  return (
    `<a class="group/link ${FEED_LINK_PREVIEW_RICH_FRAME_CLASS} transition-[border-color,background-color] duration-150 ease-standard group-hover/post:border-border-strong hover:border-border-strong hover:bg-surface-hover/40 flex flex-col" href="${escapeHtml(injectReferrerToUrl(href))}" rel="ugc nofollow noopener noreferrer" target="_blank" title="${escapeHtml(title)}">` +
    `<span class="${FEED_LINK_PREVIEW_RICH_COVER_CLASS} relative block overflow-hidden bg-surface-inset">` +
    `<img alt="" aria-hidden="true" class="feed-attachment-blur-backdrop pointer-events-none absolute inset-0 size-full scale-[1.4] object-cover blur-3xl brightness-[0.92] saturate-150" decoding="async" fetchpriority="low" loading="lazy" referrerpolicy="no-referrer" src="${src}">` +
    `<img alt="" class="${FEED_LINK_PREVIEW_RICH_COVER_IMAGE_CLASS}" decoding="async"${priority ? ' fetchpriority="high"' : ' loading="lazy"'} referrerpolicy="no-referrer" src="${src}">` +
    "</span>" +
    '<div class="flex flex-col gap-1.5 border-border-subtle border-t px-3 py-3">' +
    `<div class="line-clamp-2 font-semibold text-sm text-text-primary leading-snug">${escapeHtml(title)}</div>` +
    (description
      ? `<div class="line-clamp-2 text-text-secondary text-xs leading-snug${description.includes("\n") ? " whitespace-pre-line" : ""}">${escapeHtml(description)}</div>`
      : "") +
    '<div class="mt-0.5 flex min-w-0 items-center gap-1.5 text-text-secondary text-xs">' +
    `<img alt="" class="shrink-0 object-contain size-4 rounded-icon bg-surface-raised" decoding="async" height="32" loading="lazy" src="${favicon}" width="32">` +
    `<span class="truncate">${escapeHtml(source)}</span></div></div></a>`
  );
};
