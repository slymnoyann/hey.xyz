import { PlayIcon } from "@heroicons/react/24/solid";
import Image from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import imageKit from "@/helpers/imageKit";
import getNotificationPreviewMedia from "@/helpers/notifications/getNotificationPreviewMedia";
import type { NotificationPostFragment } from "@/indexer/generated";

interface NotificationPictureProps {
  /** Nothing else was posted: large, and under the sentence. */
  isAlone?: boolean;
  post: NotificationPostFragment;
}

/** The picture of a post, small on the right of its row. */
const NotificationPicture = ({
  isAlone = false,
  post
}: NotificationPictureProps) => {
  const media = post.isDeleted
    ? null
    : getNotificationPreviewMedia(post.metadata);

  if (!media) {
    return null;
  }

  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-well bg-surface-inset",
        "after:absolute after:inset-0 after:rounded-well after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]",
        isAlone ? "mt-1.5 size-36" : "size-14"
      )}
    >
      <Image
        alt=""
        className="size-full object-cover"
        height={isAlone ? 144 : 56}
        loading="lazy"
        src={imageKit(
          media.uri,
          isAlone ? TRANSFORMS.THUMBNAIL_BIG : TRANSFORMS.THUMBNAIL
        )}
        width={isAlone ? 144 : 56}
      />
      {media.isVideo ? (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"
        >
          <PlayIcon className={isAlone ? "size-icon-2xl" : "size-icon-md"} />
        </span>
      ) : null}
    </span>
  );
};

export default NotificationPicture;
