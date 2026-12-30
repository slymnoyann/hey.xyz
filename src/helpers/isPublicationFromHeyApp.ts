import { HEY_APP } from "@/data/constants";
import type { AnyPostFragment } from "@/indexer/generated";

interface PublicationWithOptionalApp {
  app?: null | {
    address?: null | string;
  };
}

const normalizedHeyApp = HEY_APP.toLowerCase();

export const isPublicationFromHeyApp = (
  publication: PublicationWithOptionalApp
): boolean =>
  Boolean(
    publication.app?.address &&
      publication.app.address.toLowerCase() === normalizedHeyApp
  );

export const isAnyPostPublicationFromHeyApp = (
  post: AnyPostFragment | null | undefined
): boolean => {
  if (!post) {
    return false;
  }

  if (post.__typename === "Post" || post.__typename === "Repost") {
    return isPublicationFromHeyApp(post);
  }
  return false;
};
