import { ArrowUpRightIcon, LinkIcon } from "@heroicons/react/24/outline";
import { PlayIcon } from "@heroicons/react/24/solid";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import EmbedPlayer from "@/components/Shared/Post/EmbedPlayer";
import LinkPreviewCardSkeleton from "@/components/Shared/Post/LinkPreviewCardSkeleton";
import {
  FEED_LINK_PREVIEW_RICH_COVER_CLASS,
  FEED_LINK_PREVIEW_RICH_COVER_IMAGE_CLASS,
  FEED_LINK_PREVIEW_RICH_FRAME_CLASS
} from "@/data/constants";
import { POST_OG_DESCRIPTION_MAX } from "@/helpers/buildPostDocumentTitle";
import cn from "@/helpers/cn";
import { parseEmbedPlayerFromUrl } from "@/helpers/embedPlayer";
import {
  claimFeedEagerCoverSlot,
  claimFeedLcpImage,
  preloadFeedLcpImage
} from "@/helpers/feedLcpImage";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { isRedundantLinkPreviewDescription } from "@/helpers/isRedundantLinkPreviewDescription";
import { truncatePlainTextForShare } from "@/helpers/markdownToPlainText";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import titleFromUrlSlug from "@/helpers/titleFromUrlSlug";
import useLinkUnfurl from "@/hooks/useLinkUnfurl";
import { useLocale } from "@/hooks/useLocale";

interface LinkPreviewCardProps {
  /**
   * May take the one-shot LCP claim. Only pass this for a post that has no
   * attachment — `Attachments` claims first whenever the post has its own
   * media, so the two components never compete for the same post.
   */
  canClaimLcp?: boolean;
  className?: string;
  /**
   * Feed rows near the viewport load the rich cover eagerly even when another
   * image owns LCP priority: a lazy cover inside the viewport delays LCP.
   */
  eager?: boolean;
  url: string;
}

const PATH_DISPLAY_MAX = 72;

/**
 * Nearly every preview is here within three seconds. After this the card shows
 * the link by its address; the request goes on and may still fill it.
 */
const SKELETON_MAX_MS = 3500;

const getGoogleFaviconUrl = (hostname: string, size: number): string =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=${size}`;

const fallbackPathLabel = (hostname: string, pathQueryHash: string): string => {
  const pathShown =
    pathQueryHash.length > PATH_DISPLAY_MAX
      ? `${pathQueryHash.slice(0, PATH_DISPLAY_MAX - 1)}…`
      : pathQueryHash;

  return `${hostname}${pathShown}`;
};

const X_PREVIEW_HOSTS = new Set([
  "fixupx.com",
  "fixvx.com",
  "fxtwitter.com",
  "mobile.twitter.com",
  "mobile.x.com",
  "twitter.com",
  "vxtwitter.com",
  "www.twitter.com",
  "www.x.com",
  "x.com"
]);

const isXPreviewHost = (hostname: string): boolean =>
  X_PREVIEW_HOSTS.has(hostname.toLowerCase().replace(/\.$/, ""));

const XPreviewMark = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 items-center justify-center rounded-control bg-black text-white",
      className
    )}
  >
    <svg aria-hidden className="size-4" fill="currentColor" viewBox="0 0 24 24">
      <title>X</title>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  </span>
);

const LinkPreviewFallbackIcon = ({
  className,
  inline = false
}: {
  className?: string;
  inline?: boolean;
}) =>
  inline ? (
    <LinkIcon
      aria-hidden
      className={cn("size-icon-xs shrink-0 text-text-secondary", className)}
    />
  ) : (
    <div
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-card border border-border-default bg-surface-raised text-text-secondary",
        className
      )}
    >
      <LinkIcon className="size-icon-sm" />
    </div>
  );

const LinkPreviewFavicon = ({
  className,
  hostname,
  inline = false,
  size
}: {
  className?: string;
  hostname: string;
  inline?: boolean;
  size: number;
}) => {
  const faviconUrl = useMemo(
    () => getGoogleFaviconUrl(hostname, size),
    [hostname, size]
  );
  const [hasFailed, setHasFailed] = useState(false);

  if (hasFailed) {
    return <LinkPreviewFallbackIcon className={className} inline={inline} />;
  }

  return (
    <img
      alt=""
      className={cn("shrink-0 rounded-icon object-contain", className)}
      decoding="async"
      height={size}
      loading="lazy"
      onError={() => setHasFailed(true)}
      src={faviconUrl}
      width={size}
    />
  );
};

/** Width over height at which filling the 1.91:1 band costs a tenth at most. */
const BAND_RATIO_MIN = 1.7;
const BAND_RATIO_MAX = 2.15;

const fillsLinkPreviewBand = ({
  naturalHeight,
  naturalWidth
}: HTMLImageElement): boolean => {
  const ratio = naturalWidth / naturalHeight;

  return ratio >= BAND_RATIO_MIN && ratio <= BAND_RATIO_MAX;
};

const LinkPreviewCover = ({
  canClaimLcp,
  eager,
  onFailed,
  src,
  title
}: {
  canClaimLcp: boolean;
  eager: boolean;
  /** The card drops the cover for its compact layout instead of keeping grey. */
  onFailed: () => void;
  src: string;
  title: string;
}) => {
  const [isCoverLoaded, setIsCoverLoaded] = useState(false);
  const [fillsBand, setFillsBand] = useState(false);
  const coverRef = useRef<HTMLImageElement>(null);
  // Claimed here, not in the card: the claim must only burn when a rich cover
  // actually renders, otherwise a link with no thumbnail would waste it.
  const isLcpCandidate = useMemo(
    () => (canClaimLcp ? claimFeedLcpImage({ forLinkPreview: true }) : false),
    [canClaimLcp]
  );
  // Eager is capped to the first covers: an eager cover competes with whatever
  // image actually owns LCP, so it must not apply to every mounted feed row.
  const isEagerCover = useMemo(
    () => isLcpCandidate || (eager ? claimFeedEagerCoverSlot() : false),
    [eager, isLcpCandidate]
  );

  if (isLcpCandidate) {
    preloadFeedLcpImage(src);
  }

  // An image can fail before React attaches `onError` (server-rendered or
  // cached markup), so a settled image with no pixels is checked on mount too.
  useEffect(() => {
    const image = coverRef.current;

    if (image?.complete && image.naturalWidth === 0) {
      onFailed();
    }
  }, [onFailed]);

  const markLoaded = useCallback((image: HTMLImageElement) => {
    setFillsBand(fillsLinkPreviewBand(image));
    setIsCoverLoaded(true);
  }, []);

  // A cached cover is already decoded at mount and may never fire `onLoad`;
  // mark it loaded before paint so it shows at once instead of fading in.
  useLayoutEffect(() => {
    const image = coverRef.current;

    if (image?.complete && image.naturalWidth > 0) {
      markLoaded(image);
    }
  }, [markLoaded]);

  // Covers below the LCP slot fade in like feed attachments instead of popping
  // in line by line as the bytes decode. The LCP cover is never faded: its
  // paint is the metric.
  const fadeCoverIn = !isLcpCandidate;

  const looksLikeVideo = /\bvideo\b/i.test(title);

  return (
    <span
      className={cn(
        FEED_LINK_PREVIEW_RICH_COVER_CLASS,
        "relative block overflow-hidden bg-surface-inset"
      )}
    >
      {/*
        Wide banners (a group cover is a 3.4:1 strip) cannot fill a 1.91:1 band
        without losing their sides, so the band keeps its height and the picture
        is fitted whole on top. A blurred, oversized copy of the same bytes beds
        the leftover space, exactly like an attachment backdrop: the standard
        1200×630 Open Graph image covers the band edge to edge and the bed never
        shows, while an odd ratio gets a filled frame instead of grey bars. A
        picture that is nearly that shape (16:9 above all) fills the band and
        gives a few pixels away: fitted whole, it had a blurred strip of 10px
        on either side that looked like a mistake.
      */}
      {isLcpCandidate && !isCoverLoaded ? null : (
        <img
          alt=""
          aria-hidden
          className="feed-attachment-blur-backdrop pointer-events-none absolute inset-0 size-full scale-[1.4] object-cover blur-3xl brightness-[0.92] saturate-150"
          decoding="async"
          fetchPriority="low"
          loading="lazy"
          referrerPolicy="no-referrer"
          src={src}
        />
      )}
      <img
        alt=""
        className={cn(
          FEED_LINK_PREVIEW_RICH_COVER_IMAGE_CLASS,
          fillsBand && "object-cover",
          fadeCoverIn && "transition-opacity duration-200 ease-standard",
          fadeCoverIn && !isCoverLoaded && "opacity-0"
        )}
        decoding={isLcpCandidate ? "sync" : "async"}
        fetchPriority={isLcpCandidate ? "high" : undefined}
        loading={isLcpCandidate || isEagerCover ? undefined : "lazy"}
        onError={onFailed}
        onLoad={(event) => markLoaded(event.currentTarget)}
        ref={coverRef}
        referrerPolicy="no-referrer"
        src={src}
      />
      {looksLikeVideo ? (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-black/50 text-white shadow-card">
            <PlayIcon aria-hidden className="size-icon-xl" />
          </span>
        </span>
      ) : null}
    </span>
  );
};

const LinkPreviewCard = ({
  canClaimLcp = false,
  className,
  eager = false,
  url
}: LinkPreviewCardProps) => {
  const { t } = useLocale();
  const raw = String(url).trim();
  const href = raw
    ? sanitizeHttpUrl(raw.includes("://") ? raw : `https://${raw}`)
    : null;
  const parts = href ? getExternalLinkDisplayParts(href) : null;
  const embedParent =
    typeof window === "undefined" ? "hey.xyz" : window.location.hostname;
  const player = useMemo(
    () => (href ? parseEmbedPlayerFromUrl(href, embedParent) : null),
    [embedParent, href]
  );
  const { data: unfurl, isPending } = useLinkUnfurl(player ? null : href);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    setHasTimedOut(false);
  }, [href]);

  useEffect(() => {
    if (hasTimedOut || unfurl !== undefined || !isPending) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setHasTimedOut(true);
    }, SKELETON_MAX_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [hasTimedOut, href, isPending, unfurl]);

  if (!raw || !href || !parts) {
    return null;
  }

  if (player) {
    return <EmbedPlayer className={className} player={player} />;
  }

  if (isPending && unfurl === undefined && !hasTimedOut) {
    return <LinkPreviewCardSkeleton className={className} url={href} />;
  }

  // A payload that lands after the budget still renders: `hasTimedOut` only
  // decides when to stop showing the skeleton, never to discard good data.
  const preview = unfurl ?? undefined;
  const resolvedUrl = injectReferrerToUrl(href);
  const fallbackLabel = fallbackPathLabel(parts.hostname, parts.pathQueryHash);
  const unfurlTitle = preview?.title?.trim() || "";
  // When the page could not be read (a bot wall, a timeout), a headline slug
  // in the address still reads better than the raw address.
  const slugTitle = unfurlTitle ? "" : titleFromUrlSlug(parts.pathQueryHash);
  const displayTitle = unfurlTitle || slugTitle;
  const title = displayTitle || fallbackLabel;
  const rawDescription = preview?.description?.trim() || "";
  const clippedDescription = rawDescription
    ? truncatePlainTextForShare(rawDescription, POST_OG_DESCRIPTION_MAX)
    : "";
  const description =
    clippedDescription &&
    !isRedundantLinkPreviewDescription(title, clippedDescription)
      ? clippedDescription
      : "";
  const thumbnailUrl = preview?.thumbnail_url?.trim() || "";
  // A cover that failed to load must not leave an empty grey band: the card
  // falls back to the compact text layout for that thumbnail.
  const hasRichPreview = Boolean(
    unfurlTitle && thumbnailUrl && failedCoverUrl !== thumbnailUrl
  );
  const hasTextPreview = Boolean(displayTitle);
  // `og:site_name` reads far better than the bare hostname when we have it.
  const sourceLabel = preview?.provider_name?.trim() || parts.hostname;
  const showXMark =
    preview?.provider_name === "X" || isXPreviewHost(parts.hostname);
  const sourceMark = showXMark ? (
    <XPreviewMark className="size-10" />
  ) : (
    <LinkPreviewFavicon
      className="size-10 rounded-control border border-border-default bg-surface-raised p-1"
      hostname={parts.hostname}
      size={64}
    />
  );
  const xDescription =
    preview?.provider_name === "X" && description.includes("\n\n")
      ? {
          date: description.slice(description.lastIndexOf("\n\n") + 2).trim(),
          text: description.slice(0, description.lastIndexOf("\n\n")).trim()
        }
      : null;
  const compactKicker = hasTextPreview
    ? sourceLabel
    : t("post.linkPreview.sharedLink");
  const compactTitle = displayTitle || fallbackLabel;
  const ariaLabel = `${t("post.linkPreview.sharedLink")}: ${title}`;

  return (
    <a
      aria-label={ariaLabel}
      className={cn(
        "group/link",
        FEED_LINK_PREVIEW_RICH_FRAME_CLASS,
        "transition-[border-color,background-color] duration-150 ease-standard",
        "group-hover/post:border-border-strong",
        "hover:border-border-strong hover:bg-surface-hover/40",
        hasRichPreview
          ? "flex flex-col"
          : cn(
              "flex gap-3 px-3 py-2.5",
              hasTextPreview ? "items-start" : "items-center"
            ),
        className
      )}
      href={resolvedUrl}
      onClick={stopEventPropagation}
      rel="ugc nofollow noopener noreferrer"
      target="_blank"
      title={title}
    >
      {hasRichPreview ? (
        <>
          <LinkPreviewCover
            canClaimLcp={canClaimLcp}
            eager={eager}
            onFailed={() => setFailedCoverUrl(thumbnailUrl)}
            src={thumbnailUrl}
            title={title}
          />
          <div className="flex flex-col gap-1.5 border-border-subtle border-t px-3 py-3">
            <div className="line-clamp-2 font-semibold text-sm text-text-primary leading-snug">
              {title}
            </div>
            {description ? (
              <div
                className={cn(
                  "line-clamp-2 text-text-secondary text-xs leading-snug",
                  description.includes("\n") && "whitespace-pre-line"
                )}
              >
                {description}
              </div>
            ) : null}
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-text-secondary text-xs">
              <LinkPreviewFavicon
                className="size-4 rounded-icon bg-surface-raised"
                hostname={parts.hostname}
                inline
                size={32}
              />
              <span className="truncate">{sourceLabel}</span>
            </div>
          </div>
        </>
      ) : hasTextPreview ? (
        <>
          {sourceMark}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="truncate font-medium text-text-secondary text-xs tracking-wide">
              {compactKicker}
            </div>
            <div className="line-clamp-2 font-semibold text-sm text-text-primary leading-snug">
              {compactTitle}
            </div>
            {description ? (
              <div
                className={cn(
                  "line-clamp-2 text-text-secondary text-xs leading-snug",
                  description.includes("\n") && "whitespace-pre-line"
                )}
              >
                {xDescription?.text ?? description}
              </div>
            ) : null}
            {xDescription?.date ? (
              <div className="text-text-secondary text-xs">
                {xDescription.date}
              </div>
            ) : null}
          </div>
          <ArrowUpRightIcon
            aria-hidden
            className="mt-0.5 size-icon-xs shrink-0 text-text-tertiary transition-[color,transform] duration-150 ease-standard group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-text-primary motion-reduce:group-hover/link:translate-x-0 motion-reduce:group-hover/link:translate-y-0"
          />
        </>
      ) : (
        <>
          {sourceMark}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="truncate font-medium text-text-secondary text-xs">
              {compactKicker}
            </div>
            <div className="truncate font-semibold text-sm text-text-primary">
              {compactTitle}
            </div>
          </div>
          <ArrowUpRightIcon
            aria-hidden
            className="size-icon-xs shrink-0 text-text-tertiary transition-[color,transform] duration-150 ease-standard group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-text-primary motion-reduce:group-hover/link:translate-x-0 motion-reduce:group-hover/link:translate-y-0"
          />
        </>
      )}
    </a>
  );
};

export default memo(LinkPreviewCard);
