import { getMetadataContentWarning } from "@/helpers/contentWarning";
import getPostData from "@/helpers/getPostData";
import { isPostEmbeddable } from "@/helpers/isPostEmbeddable";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";

type PostTitleSource = Parameters<typeof isPostEmbeddable>[0] & {
  metadata?: Parameters<typeof getPostData>[0];
};

/**
 * The words a post's `<title>` may quote, or null when it must not quote any.
 *
 * Same rule as `public/og/post.php`: a post a guest cannot read, or one behind
 * a content warning, keeps the share title so its text never reaches a search
 * result. Otherwise the body, or an article's title when the body is empty.
 */
export const resolvePostTitleContent = (
  post: null | PostTitleSource | undefined
): null | string => {
  if (
    !post ||
    post.isDeleted ||
    !isPostEmbeddable(post) ||
    getMetadataContentWarning(post.metadata)
  ) {
    return null;
  }

  const data = getPostData(post.metadata);

  return (
    markdownToPlainText(data?.content ?? "") ||
    markdownToPlainText(data?.title ?? "") ||
    null
  );
};
