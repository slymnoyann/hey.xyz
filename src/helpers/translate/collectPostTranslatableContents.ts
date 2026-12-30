import getPostData from "@/helpers/getPostData";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

export const collectPostTranslatableContents = (
  post: AnyPostFragment
): string[] => {
  const targetPost = isRepost(post) ? post.repostOf : post;

  if (!targetPost || targetPost.isDeleted) {
    return [];
  }

  const contents: string[] = [];
  const postData = targetPost.metadata
    ? getPostData(targetPost.metadata)
    : null;
  const content = postData?.content?.trim();

  if (content) {
    contents.push(content);
  }

  if (targetPost.__typename !== "Post" || !targetPost.quoteOf) {
    return contents;
  }

  if (targetPost.quoteOf.isDeleted) {
    return contents;
  }

  const quoteData = targetPost.quoteOf.metadata
    ? getPostData(targetPost.quoteOf.metadata)
    : null;
  const quoteContent = quoteData?.content?.trim();

  if (quoteContent) {
    contents.push(quoteContent);
  }

  return contents;
};
