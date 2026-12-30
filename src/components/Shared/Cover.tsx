import { useRef, useState } from "react";
import { BRAND_COLOR, STATIC_IMAGES_URL, TRANSFORMS } from "@/data/constants";
import imageKit from "@/helpers//imageKit";
import sanitizeDStorageUrl from "@/helpers//sanitizeDStorageUrl";
import cn from "@/helpers/cn";
import {
  buildCoverLcpSrcSet,
  PROFILE_COVER_LCP_SIZES
} from "@/helpers/feedLcpImage";
import { hapticSelection } from "@/helpers/haptics";
import {
  isBrowserImageCached,
  rememberLoadedImage
} from "@/helpers/isBrowserImageCached";
import { isLandingPage } from "@/helpers/navigation/landing";
import useHeyRouteLcpMediaRef, {
  useHeyRouteLcpImmediateSettle
} from "@/hooks/useHeyRouteLcpMediaRef";

interface CoverProps {
  className?: string;
  cover: string;
  expandLabel?: string;
  onExpand?: () => void;
  preserveAspect?: boolean;
  priority?: boolean;
}

const resolveCoverSources = (cover: string) => {
  const isDefaultCover = cover.includes(STATIC_IMAGES_URL);
  const sanitized = isDefaultCover
    ? `${STATIC_IMAGES_URL}/patterns/2.svg`
    : sanitizeDStorageUrl(cover);
  const desktopSrc = isDefaultCover
    ? sanitized
    : imageKit(sanitized, TRANSFORMS.COVER);
  const mobileSrc = isDefaultCover
    ? sanitized
    : imageKit(sanitized, TRANSFORMS.COVER_MOBILE);
  const expandedSrc = isDefaultCover
    ? null
    : imageKit(sanitized, TRANSFORMS.EXPANDED_COVER);

  return { desktopSrc, expandedSrc, isDefaultCover, mobileSrc };
};

const Cover = ({
  className,
  cover,
  expandLabel,
  onExpand,
  preserveAspect = false,
  priority = false
}: CoverProps) => {
  const { desktopSrc, isDefaultCover, mobileSrc } = resolveCoverSources(cover);
  const canExpand = Boolean(onExpand && !isDefaultCover);
  const defaultCoverRef = useRef<HTMLDivElement | null>(null);
  const lcpImageRef = useHeyRouteLcpMediaRef(priority && !isDefaultCover);
  useHeyRouteLcpImmediateSettle(priority && isDefaultCover, defaultCoverRef);
  // A cover that is not here yet fades in: a wide dark picture that replaced
  // the grey in one frame was a flash across the whole page. Not on the page a
  // visit begins with, where the cover is what the first paint is judged by.
  const [isShown, setIsShown] = useState(
    () => isLandingPage() || isBrowserImageCached(desktopSrc)
  );
  const [fadesIn] = useState(!isShown);
  const frameClassName = cn(
    preserveAspect ? "aspect-[1350/400] w-full" : "h-52 sm:h-64",
    "md:rounded-control",
    className
  );

  if (isDefaultCover) {
    return (
      <div className="mx-auto">
        <div
          className={frameClassName}
          data-hey-lcp-media={priority ? "" : undefined}
          ref={defaultCoverRef}
          style={{
            backgroundColor: BRAND_COLOR,
            backgroundImage: `url(${desktopSrc})`,
            backgroundPosition: "center center",
            backgroundRepeat: "repeat",
            backgroundSize: "30%"
          }}
        />
      </div>
    );
  }

  const image = (
    <img
      alt=""
      className={cn(
        "size-full object-cover",
        fadesIn
          ? "transition-[opacity,transform] duration-300 ease-standard"
          : canExpand && "transition-transform duration-300 ease-standard",
        canExpand &&
          "group-hover/cover:scale-[1.015] motion-reduce:group-hover/cover:scale-100",
        !isShown && "opacity-0"
      )}
      data-hey-lcp-media={priority ? "" : undefined}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : undefined}
      height={400}
      loading={priority ? "eager" : "lazy"}
      onError={() => setIsShown(true)}
      onLoad={(event) => {
        rememberLoadedImage(desktopSrc, event.currentTarget.currentSrc);
        setIsShown(true);
      }}
      ref={lcpImageRef}
      sizes={PROFILE_COVER_LCP_SIZES}
      src={desktopSrc}
      // Same builder as the preload, so both pick the same file.
      srcSet={buildCoverLcpSrcSet(mobileSrc, desktopSrc)}
      width={1350}
    />
  );

  return (
    <div className="mx-auto">
      {canExpand ? (
        <button
          aria-label={expandLabel}
          className={cn(
            frameClassName,
            "group/cover relative block cursor-pointer overflow-hidden bg-surface-inset transition-opacity duration-200 ease-standard hover:opacity-95 focus-visible:opacity-95"
          )}
          onClick={() => {
            hapticSelection();
            onExpand?.();
          }}
          type="button"
        >
          {image}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface-raised to-transparent"
          />
        </button>
      ) : (
        <div
          className={cn(
            frameClassName,
            "relative overflow-hidden bg-surface-inset"
          )}
        >
          {image}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface-raised to-transparent"
          />
        </div>
      )}
    </div>
  );
};

export default Cover;
export { resolveCoverSources };
