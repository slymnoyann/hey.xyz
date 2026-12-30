import { LinkIcon, PhotoIcon, PlayIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo, useState } from "react";
import { StockChangeLabel } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import getPostData from "@/helpers/getPostData";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { isRepost } from "@/helpers/postHelpers";
import { resolvePostLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";
import {
  findContentCashtags,
  findStockCashtags
} from "@/helpers/resolveStockCashtag";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { buildTokenizedStockSymbolIndex } from "@/helpers/tokenizedStocks";
import useLinkUnfurl from "@/hooks/useLinkUnfurl";
import { useTokenizedStockSymbols } from "@/hooks/useTokenizedStock";
import type { AnyPostFragment } from "@/indexer/generated";
import type { AttachmentData, MetadataAsset } from "@/types/misc";

const THUMB_CLASS = cn(
  SURFACE_WELL_FRAMED_CLASS,
  "relative h-[4.5rem] w-[6.5rem] shrink-0 overflow-hidden"
);
const THUMB_IMAGE_TRANSFORM = "tr:w-320,f-auto,q-80";

export type QuoteAsideMedia =
  | {
      durationSeconds?: number;
      fallbackSrc?: string;
      kind: "image" | "video";
      src: string;
    }
  | { hostname: string; href: string; kind: "link"; title: string }
  | {
      change: number | null;
      iconUrl: string | null;
      kind: "stock";
      name: string;
      ticker: string;
    };

const formatClock = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;

  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
};

const firstImageUri = (
  asset: MetadataAsset | undefined,
  attachments: AttachmentData[]
): string | null => {
  if (asset?.type === "Image" && asset.uri) {
    return asset.uri;
  }

  return (
    attachments.find((attachment) => attachment.type === "Image")?.uri ?? null
  );
};

const videoPoster = (
  asset: MetadataAsset | undefined,
  attachments: AttachmentData[]
): { durationSeconds?: number; src: string } | null => {
  const attachment = attachments.find((item) => item.type === "Video");
  const isVideo = asset?.type === "Video" || Boolean(attachment);

  if (!isVideo) {
    return null;
  }

  return {
    durationSeconds:
      asset?.type === "Video" ? asset.durationSeconds : undefined,
    src:
      (asset?.type === "Video" ? asset.cover : undefined) ||
      attachment?.coverUri ||
      ""
  };
};

export const useQuoteAsideMedia = (
  post: AnyPostFragment | null | undefined
): QuoteAsideMedia | null => {
  const target = post && isRepost(post) ? post.repostOf : post;
  const metadata = target?.metadata;
  const postData = metadata ? getPostData(metadata) : null;
  const content = postData?.content || "";
  const attachments = postData?.attachments ?? [];
  const asset = postData?.asset;
  const imageUri = firstImageUri(asset, attachments);
  const video = imageUri ? null : videoPoster(asset, attachments);
  const isLive =
    !imageUri && !video && metadata?.__typename === "LivestreamMetadata";
  const hasPrimaryMedia = Boolean(imageUri || video || isLive);
  const cashtags = useMemo(
    () => (hasPrimaryMedia ? [] : findContentCashtags(content)),
    [content, hasPrimaryMedia]
  );
  const { data: matchedTokens, isPending } = useTokenizedStockSymbols(cashtags);
  const stock = useMemo(() => {
    if (hasPrimaryMedia || cashtags.length === 0 || isPending) {
      return null;
    }

    const symbols = buildTokenizedStockSymbolIndex(
      matchedTokens ? { ranges: [], tokens: matchedTokens } : null
    );

    return findStockCashtags(content, symbols)[0] ?? null;
  }, [cashtags.length, content, hasPrimaryMedia, isPending, matchedTokens]);
  const linkUrl =
    hasPrimaryMedia || stock ? null : resolvePostLinkPreviewUrl(target);
  const unfurl = useLinkUnfurl(linkUrl);

  if (!target || target.isDeleted) {
    return null;
  }

  if (imageUri) {
    const transformedSrc = getFeedAttachmentImageSrc(
      imageUri,
      THUMB_IMAGE_TRANSFORM
    );

    return {
      fallbackSrc: transformedSrc !== imageUri ? imageUri : undefined,
      kind: "image",
      src: transformedSrc
    };
  }

  if (video) {
    const transformedSrc = video.src
      ? getFeedAttachmentImageSrc(video.src, THUMB_IMAGE_TRANSFORM)
      : "";

    return {
      durationSeconds: video.durationSeconds,
      fallbackSrc:
        video.src && transformedSrc !== video.src ? video.src : undefined,
      kind: "video",
      src: transformedSrc
    };
  }

  if (isLive) {
    return { kind: "video", src: "" };
  }

  if (stock) {
    return {
      change: stock.change24h ?? null,
      iconUrl: stock.iconUrl,
      kind: "stock",
      name: stock.name,
      ticker: stock.ticker
    };
  }

  if (linkUrl) {
    const safeHref = sanitizeHttpUrl(
      linkUrl.includes("://") ? linkUrl : `https://${linkUrl}`
    );

    if (safeHref) {
      const parts = getExternalLinkDisplayParts(safeHref);
      const hostname =
        unfurl.data?.provider_name?.trim() || parts?.hostname || safeHref;
      const title =
        unfurl.data?.title?.trim() ||
        (parts ? `${parts.hostname}${parts.pathQueryHash}` : safeHref);

      return {
        hostname: parts?.hostname || hostname,
        href: injectReferrerToUrl(safeHref),
        kind: "link",
        title
      };
    }
  }

  return null;
};

export const QuoteLinkChip = ({
  media
}: {
  media: Extract<QuoteAsideMedia, { kind: "link" }>;
}) => {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(media.hostname)}&sz=32`;

  return (
    <a
      className={cn(
        SURFACE_WELL_FRAMED_CLASS,
        "mt-2 flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-text-secondary text-xs transition-colors duration-150 ease-standard hover:border-border-strong hover:text-text-primary"
      )}
      href={media.href}
      onClick={stopEventPropagation}
      rel="ugc nofollow noopener noreferrer"
      target="_blank"
      title={media.title}
    >
      {faviconFailed ? (
        <LinkIcon aria-hidden className="size-icon-xs shrink-0" />
      ) : (
        <img
          alt=""
          className="size-3.5 shrink-0 rounded-icon object-contain"
          decoding="async"
          height={14}
          loading="lazy"
          onError={() => setFaviconFailed(true)}
          src={faviconUrl}
          width={14}
        />
      )}
      <span className="min-w-0 flex-1 truncate font-medium text-text-primary">
        {media.title}
      </span>
      <span className="shrink-0 text-text-tertiary">{media.hostname}</span>
    </a>
  );
};

/** The stock's logo whole, over its name and its day. */
const StockThumb = ({
  media
}: {
  media: Extract<QuoteAsideMedia, { kind: "stock" }>;
}) => (
  <div className="flex size-full flex-col items-center justify-center gap-2">
    <StockLogo
      className="size-8 rounded-icon ring-1 ring-border-subtle"
      iconUrl={media.iconUrl}
      name={media.name}
      pixels={32}
    />
    <span className="flex max-w-full items-center gap-1 px-1.5 text-xs leading-none">
      <span className="truncate font-semibold text-text-primary">
        {media.ticker}
      </span>
      <StockChangeLabel className="shrink-0" isShort value={media.change} />
    </span>
  </div>
);

const QuoteAsideThumb = ({
  media
}: {
  media: Exclude<QuoteAsideMedia, { kind: "link" }>;
}) => {
  const mediaSrc = media.kind === "stock" ? "" : media.src;
  const mediaFallbackSrc =
    media.kind === "stock" ? undefined : media.fallbackSrc;
  const [imageStage, setImageStage] = useState<
    "primary" | "fallback" | "error"
  >("primary");

  useEffect(() => {
    setImageStage("primary");
  }, [mediaFallbackSrc, mediaSrc]);

  if (media.kind === "stock") {
    return (
      <div aria-hidden className={THUMB_CLASS}>
        <StockThumb media={media} />
      </div>
    );
  }

  const durationLabel =
    media.kind === "video" && media.durationSeconds
      ? formatClock(media.durationSeconds)
      : null;
  const activeSrc =
    imageStage === "primary"
      ? media.src
      : imageStage === "fallback"
        ? (media.fallbackSrc ?? "")
        : "";

  const handleImageError = () => {
    if (imageStage === "primary" && media.fallbackSrc) {
      setImageStage("fallback");
      return;
    }

    setImageStage("error");
  };

  return (
    <div aria-hidden className={THUMB_CLASS}>
      {activeSrc ? (
        <img
          alt=""
          className="size-full object-cover transition-transform duration-200 ease-standard group-hover/quote:scale-[1.03] motion-reduce:group-hover/quote:scale-100"
          decoding="async"
          loading="lazy"
          onError={handleImageError}
          src={activeSrc}
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-surface-hover text-text-secondary">
          {media.kind === "video" ? (
            <PlayIcon className="size-icon-lg" />
          ) : (
            <PhotoIcon className="size-icon-lg" />
          )}
        </div>
      )}
      {durationLabel ? (
        <span className="absolute bottom-1 left-1 rounded-control bg-black/70 px-1 py-0.5 font-medium text-white text-xs tabular-nums leading-none">
          {durationLabel}
        </span>
      ) : null}
    </div>
  );
};

export default QuoteAsideThumb;
