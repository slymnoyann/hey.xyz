/**
 * The frame Attachments.tsx gives a post's pictures, applied to the server
 * view's copy of its markup: shell and grid classes, frame and cell aspect,
 * and the responsive image the first picture asks for. Same helpers, same
 * inputs (metadata sizes, the natural-size cache, the layout tier).
 */
import { TRANSFORMS } from "@/data/constants";
import { getAttachmentCellAspect } from "@/helpers/attachmentGridLayout";
import { readFeedAttachmentNaturalSize } from "@/helpers/feedAttachmentNaturalSizeCache";
import { resolveFeedLcpPreload } from "@/helpers/feedLcpImage";
import {
  getFeedAttachmentImageSrc,
  isGifAttachmentUri
} from "@/helpers/feedMediaUrl";
import getPostData from "@/helpers/getPostData";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import { readImagePixelSize } from "@/helpers/readImagePixelSize";
import {
  type FeedMediaFrameDensity,
  getFeedMediaFrameFillClass,
  getFeedMediaFrameStyle,
  isQuotedMediaDensity,
  resolveFeedMediaFrame
} from "@/helpers/resolveFeedMediaFrame";
import { sanitizeMediaDimension } from "@/helpers/sanitizeMediaDimension";
import type { PostMetadataLike } from "@/types/lensFragments";

interface ImageItem {
  height?: number | null;
  uri: string;
  width?: number | null;
}

/** Attachments.tsx `imageItems`. */
const imageItems = (metadata: PostMetadataLike): ImageItem[] => {
  const data = getPostData(metadata);
  const attachments = (data?.attachments ?? []).slice(0, 10);
  const asset = data?.asset;

  if (asset?.type === "Video" || asset?.type === "Audio") {
    return [];
  }

  const images: ImageItem[] = attachments.filter(
    (item) => item.type === "Image"
  );

  if (
    asset?.type === "Image" &&
    asset.uri &&
    !images.some((item) => item.uri === asset.uri)
  ) {
    images.unshift({
      height: asset.height,
      uri: asset.uri,
      width: asset.width
    });
  }

  const unique = new Map<string, ImageItem>();

  for (const item of images) {
    if (!unique.has(item.uri)) {
      unique.set(item.uri, item);
    }
  }

  return [...unique.values()].slice(0, 10);
};

const setStyle = (
  element: HTMLElement,
  style: Record<string, string | undefined>
): void => {
  element.removeAttribute("style");

  for (const [name, value] of Object.entries(style)) {
    if (value !== undefined) {
      (element.style as unknown as Record<string, string>)[name] = value;
    }
  }
};

export const applyAttachmentFrame = (
  shell: HTMLElement,
  metadata: PostMetadataLike,
  density: FeedMediaFrameDensity,
  tier: FeedViewportTier,
  isDetail: boolean,
  measured: { height: number; width: number } | null = null
): void => {
  const items = imageItems(metadata);
  const grid = shell.firstElementChild as HTMLElement | null;

  if (items.length === 0 || !grid) {
    return;
  }

  const count = items.length;
  const isSingleImage = count === 1;
  const primary = items[0] as ImageItem;
  const cached = readFeedAttachmentNaturalSize(primary.uri);
  const hasMetadata = Boolean(
    sanitizeMediaDimension(primary.width) &&
      sanitizeMediaDimension(primary.height)
  );
  const pending =
    isSingleImage &&
    !measured &&
    !cached &&
    !hasMetadata &&
    !isGifAttachmentUri(primary.uri);
  const isQuoted = isQuotedMediaDensity(density);
  const frame = resolveFeedMediaFrame({
    density,
    height: measured?.height ?? cached?.height ?? primary.height,
    imageCount: count,
    isFeedSingleImage: isSingleImage,
    mediaType: "image",
    tier,
    width: measured?.width ?? cached?.width ?? primary.width
  });
  const isNarrowPortraitStage =
    isSingleImage &&
    !isQuoted &&
    !pending &&
    tier !== "mobile" &&
    !frame.fillsColumn &&
    frame.frameWidthPx < frame.maxWidthPx * 0.65;
  const frameStyle = getFeedMediaFrameStyle(frame, tier) as Record<
    string,
    string | undefined
  >;

  // Only the classes Attachments.tsx switches; the rest is the template's.
  const toggle = (element: HTMLElement, classes: string, on: boolean): void => {
    for (const name of classes.split(" ")) {
      element.classList.toggle(name, on);
    }
  };
  const fillClass = getFeedMediaFrameFillClass(frame, tier);

  toggle(shell, "flex items-center justify-center", isNarrowPortraitStage);
  toggle(shell, "w-full", isNarrowPortraitStage || fillClass === "w-full");
  toggle(shell, "min-w-0", isQuoted);
  setStyle(
    shell,
    isNarrowPortraitStage ? { height: `${frame.frameHeightPx}px` } : frameStyle
  );
  toggle(grid, "shrink-0", isNarrowPortraitStage);
  toggle(grid, "w-full", !isNarrowPortraitStage);
  toggle(grid, "invisible", pending);
  setStyle(grid, isNarrowPortraitStage ? frameStyle : {});

  const transform =
    tier === "mobile"
      ? TRANSFORMS.ATTACHMENT_FEED_MOBILE
      : TRANSFORMS.ATTACHMENT_FEED;

  [...grid.children].forEach((cell, index) => {
    const tile = cell.firstElementChild as HTMLElement | null;
    const item = items[index];

    if (!tile || !item) {
      return;
    }

    if (count === 1) {
      const aspect = getAttachmentCellAspect(
        count,
        index,
        frame.aspectWidth,
        frame.aspectHeight
      );
      setStyle(tile, {
        aspectRatio: `${aspect.aspectWidth} / ${aspect.aspectHeight}`
      });
    }

    if (index !== 0 || isGifAttachmentUri(item.uri)) {
      return;
    }

    const image = tile.querySelector<HTMLImageElement>(
      "img:not([aria-hidden])"
    );

    if (!image) {
      return;
    }

    // handlePrimaryNaturalSize: decoded pixels win on the post page, and in
    // the feed when metadata had no size.
    if (isSingleImage && !measured && (isDetail || !hasMetadata)) {
      const adopt = (): void => {
        if (image.naturalWidth > 0 && shell.isConnected) {
          applyAttachmentFrame(
            shell,
            metadata,
            density,
            tier,
            isDetail,
            readImagePixelSize(image)
          );
        }
      };

      if (image.complete) {
        queueMicrotask(adopt);
      } else {
        image.addEventListener("load", adopt, { once: true });
      }
    }

    if (measured) {
      return;
    }

    const preload = resolveFeedLcpPreload(
      getFeedAttachmentImageSrc(item.uri, TRANSFORMS.ATTACHMENT_FEED_MOBILE),
      getFeedAttachmentImageSrc(item.uri, TRANSFORMS.ATTACHMENT_FEED),
      { desktopCssWidthPx: frame.frameWidthPx }
    );

    if (image.hasAttribute("srcset")) {
      image.setAttribute("sizes", preload.imagesizes);
      image.setAttribute("srcset", preload.imagesrcset);
      image.setAttribute("src", preload.href);
    } else if (image.hasAttribute("fetchpriority")) {
      // The LCP picture: one exact URL, the one the preload asked for.
      image.setAttribute("src", preload.href);
    } else {
      image.setAttribute("src", getFeedAttachmentImageSrc(item.uri, transform));
    }
  });
};
