import getPostData from "@/helpers/getPostData";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import type { AttachmentData, MetadataAsset } from "@/types/misc";

export interface PostLightboxMediaItem {
  id: string;
  type: "Image" | "Video";
  uri: string;
  posterUri?: string;
  alt?: string;
  width?: number;
  height?: number;
}

const pushUniqueMediaItem = (
  items: PostLightboxMediaItem[],
  seen: Set<string>,
  item: PostLightboxMediaItem
): void => {
  if (seen.has(item.uri)) {
    return;
  }

  seen.add(item.uri);
  items.push(item);
};

const appendAssetMedia = (
  items: PostLightboxMediaItem[],
  seen: Set<string>,
  asset: MetadataAsset | undefined
): void => {
  if (!asset?.uri) {
    return;
  }

  if (asset.type === "Image") {
    pushUniqueMediaItem(items, seen, {
      alt: asset.alt,
      height: asset.height,
      id: `image:${asset.uri}`,
      type: "Image",
      uri: asset.uri,
      width: asset.width
    });
    return;
  }

  if (asset.type === "Video") {
    pushUniqueMediaItem(items, seen, {
      height: asset.height,
      id: `video:${asset.uri}`,
      posterUri: asset.cover,
      type: "Video",
      uri: asset.uri,
      width: asset.width
    });
  }
};

const appendAttachmentMedia = (
  items: PostLightboxMediaItem[],
  seen: Set<string>,
  attachments: AttachmentData[]
): void => {
  for (const attachment of attachments) {
    if (attachment.type === "Image") {
      pushUniqueMediaItem(items, seen, {
        alt: attachment.alt,
        height: attachment.height,
        id: `image:${attachment.uri}`,
        type: "Image",
        uri: attachment.uri,
        width: attachment.width
      });
      continue;
    }

    if (attachment.type === "Video") {
      pushUniqueMediaItem(items, seen, {
        height: attachment.height,
        id: `video:${attachment.uri}`,
        posterUri: attachment.coverUri,
        type: "Video",
        uri: attachment.uri,
        width: attachment.width
      });
    }
  }
};

export const getTargetPostForLightbox = (
  post: AnyPostFragment
): PostFragment | null => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target || target.isDeleted) {
    return null;
  }

  return target;
};

export const getPostLightboxMediaItems = (
  post: AnyPostFragment
): PostLightboxMediaItem[] => {
  const target = getTargetPostForLightbox(post);

  if (!target?.metadata) {
    return [];
  }

  const postData = getPostData(target.metadata);
  const items: PostLightboxMediaItem[] = [];
  const seen = new Set<string>();

  appendAssetMedia(items, seen, postData?.asset);
  appendAttachmentMedia(items, seen, postData?.attachments ?? []);

  return items;
};

export const postHasLightboxMedia = (post: AnyPostFragment): boolean =>
  getPostLightboxMediaItems(post).length > 0;

export const postHasLightboxVideo = (post: AnyPostFragment): boolean =>
  getPostLightboxMediaItems(post).some((item) => item.type === "Video");
