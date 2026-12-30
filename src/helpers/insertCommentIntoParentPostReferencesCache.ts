import type { ApolloClient, Reference } from "@apollo/client";
import type { PostFragment } from "@/indexer/generated";

const isParentCommentReferencesField = (
  storeFieldName: string,
  parentPostId: string
): boolean => {
  if (!storeFieldName.startsWith("postReferences:")) {
    return false;
  }

  if (!storeFieldName.includes(parentPostId)) {
    return false;
  }

  return (
    storeFieldName.includes("CommentOn") ||
    storeFieldName.includes("COMMENT_ON")
  );
};

/**
 * Prepend an indexed comment into cached parent `postReferences` pages so the
 * thread UI can show it before the indexer list catches up.
 */
export const insertCommentIntoParentPostReferencesCache = (
  client: ApolloClient<object>,
  parentPostId: string,
  commentPost: PostFragment
): boolean => {
  if (!parentPostId || commentPost.__typename !== "Post" || !commentPost.id) {
    return false;
  }

  let wrote = false;

  client.cache.modify({
    fields: {
      postReferences(existing, { readField, storeFieldName, toReference }) {
        const current = existing as
          | { items?: readonly Reference[] }
          | null
          | undefined;

        if (
          !current?.items ||
          !isParentCommentReferencesField(storeFieldName, parentPostId)
        ) {
          return existing;
        }

        const commentRef = toReference(commentPost, true);

        if (!commentRef) {
          return existing;
        }

        const alreadyPresent = current.items.some(
          (itemRef) =>
            String(readField("id", itemRef) ?? "") === String(commentPost.id)
        );

        if (alreadyPresent) {
          return existing;
        }

        wrote = true;

        return {
          ...current,
          items: [commentRef, ...current.items]
        };
      }
    }
  });

  return wrote;
};
