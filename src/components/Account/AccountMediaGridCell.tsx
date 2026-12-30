import { PlayIcon } from "@heroicons/react/24/solid";
import {
  type MouseEvent,
  memo,
  type PointerEvent,
  useCallback,
  useRef
} from "react";
import { Link } from "react-router";
import Image from "@/components/Shared/UI/Image";
import { PLACEHOLDER_IMAGE, TRANSFORMS } from "@/data/constants";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import getPostData from "@/helpers/getPostData";
import { hapticSelection } from "@/helpers/haptics";
import {
  getPostLightboxMediaItems,
  postHasLightboxMedia,
  postHasLightboxVideo
} from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { prefetchReelsMediaLightbox } from "@/helpers/mediaLightbox/prefetchReelsMediaLightbox";
import { setReelsImageHandoff } from "@/helpers/mediaLightbox/reelsImageHandoff";
import { captureMediaLightboxOrigin } from "@/helpers/mediaLightbox/reelsOpenTransition";
import getNotificationPreviewMedia from "@/helpers/notifications/getNotificationPreviewMedia";
import { isRepost } from "@/helpers/postHelpers";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import { useLocale } from "@/hooks/useLocale";
import type { AnyPostFragment } from "@/indexer/generated";
import { mediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";

interface AccountMediaGridCellProps {
  post: AnyPostFragment;
  priority?: boolean;
}

const cellClassName =
  "group relative aspect-square size-full overflow-hidden bg-surface-inset outline-none! transition-opacity duration-150 ease-standard hover:opacity-95 focus-visible:opacity-95 after:pointer-events-none after:absolute after:inset-0 after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]";

const TAP_MOVE_PX = 12;

const AccountMediaGridCell = ({
  post,
  priority = false
}: AccountMediaGridCellProps) => {
  const { t } = useLocale();
  const target = isRepost(post) ? post.repostOf : post;
  const pointerRef = useRef<{
    opened: boolean;
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);

  const handlePrefetchLightbox = useCallback(() => {
    prefetchReelsMediaLightbox({
      includeVideo: postHasLightboxVideo(post)
    });
  }, [post]);

  const {
    handlePointerDown: handleLightboxPrefetchPointerDown,
    handlePointerEnter: handleLightboxPrefetchPointerEnter,
    handlePointerLeave: handleLightboxPrefetchPointerLeave
  } = useDeferredHoverPrefetch(handlePrefetchLightbox);

  const handleOpenLightbox = useCallback(
    (cell: HTMLElement | null) => {
      const image = cell?.querySelector("img");
      const posterUrl = image?.currentSrc || image?.src || null;
      const mediaItem = getPostLightboxMediaItems(post)[0];

      if (mediaItem && posterUrl) {
        setReelsImageHandoff(mediaItem.uri, posterUrl);
      }

      hapticSelection();
      mediaLightboxStore.getState().open({
        mediaIndex: 0,
        origin: captureMediaLightboxOrigin(cell, posterUrl),
        post
      });
    },
    [post]
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      handleLightboxPrefetchPointerDown(event);

      if (event.button !== 0) {
        return;
      }

      pointerRef.current = {
        opened: false,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY
      };
    },
    [handleLightboxPrefetchPointerDown]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const start = pointerRef.current;

      if (!start || start.pointerId !== event.pointerId || start.opened) {
        return;
      }

      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;

      if (deltaX * deltaX + deltaY * deltaY > TAP_MOVE_PX ** 2) {
        pointerRef.current = null;
      }
    },
    []
  );

  const handlePointerUp = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const start = pointerRef.current;

      if (!start || start.pointerId !== event.pointerId || start.opened) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      start.opened = true;
      handleOpenLightbox(event.currentTarget);
    },
    [handleOpenLightbox]
  );

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      if (pointerRef.current?.opened) {
        pointerRef.current = null;
        return;
      }

      pointerRef.current = null;
      handleOpenLightbox(event.currentTarget);
    },
    [handleOpenLightbox]
  );

  if (!target || target.__typename !== "Post" || !target.slug) {
    return null;
  }

  const preview = getNotificationPreviewMedia(target.metadata);
  const postData = getPostData(target.metadata);
  const isVideo =
    postData?.asset?.type === "Video" ||
    postData?.attachments?.some((attachment) => attachment.type === "Video");
  const uri = preview?.uri || PLACEHOLDER_IMAGE;
  const src = getFeedAttachmentImageSrc(uri, TRANSFORMS.ATTACHMENT_FEED_MOBILE);
  const canOpenLightbox = postHasLightboxMedia(post);

  const media = (
    <>
      <Image
        alt={preview?.alt ?? ""}
        className="size-full object-cover transition-transform duration-300 ease-standard group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        height={390}
        loading={priority ? "eager" : "lazy"}
        src={src}
        width={390}
      />
      {isVideo ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25"
        >
          <PlayIcon className="size-icon-3xl text-white drop-shadow-md" />
        </span>
      ) : null}
    </>
  );

  if (canOpenLightbox) {
    return (
      <button
        aria-label={t("post.openPost")}
        className={cellClassName}
        onClick={handleClick}
        onPointerCancel={() => {
          pointerRef.current = null;
        }}
        onPointerDown={handlePointerDown}
        onPointerEnter={handleLightboxPrefetchPointerEnter}
        onPointerLeave={handleLightboxPrefetchPointerLeave}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        type="button"
      >
        {media}
      </button>
    );
  }

  return (
    <Link
      aria-label={t("post.openPost")}
      className={cellClassName}
      to={`/posts/${target.slug}`}
    >
      {media}
    </Link>
  );
};

export default memo(AccountMediaGridCell);
