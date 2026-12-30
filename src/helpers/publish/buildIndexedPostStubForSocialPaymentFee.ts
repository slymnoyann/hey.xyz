import type { Address } from "viem";
import {
  SocialPaymentActionType,
  type SocialPaymentActionType as SocialPaymentActionTypeValue
} from "@/helpers/socialPaymentAction";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import type { PostFragment } from "@/indexer/generated";
import type { PendingSocialPaymentFeeRecord } from "@/store/persisted/usePendingSocialPaymentFeeStore";

type TargetPostSnapshot = Pick<PostFragment, "author" | "feed">;

type ReferencedPostSnapshot = {
  author: { address: string };
  feed?: { address?: string | null } | null;
  id?: string;
};

const buildReferencedPostSnapshot = (referencedPost: ReferencedPostSnapshot) =>
  ({
    __typename: "Post",
    author: referencedPost.author,
    feed: referencedPost.feed ?? null,
    id: referencedPost.id ?? "0"
  }) as unknown as Pick<PostFragment, "author" | "feed" | "id">;

export const buildIndexedPostStubForSocialPaymentFee = (
  input:
    | {
        context: "repost";
        postId: string;
        targetPost: TargetPostSnapshot;
      }
    | {
        context: "createPost";
        postId: string;
        reference?: "comment" | "quote";
        referencedPost?: ReferencedPostSnapshot;
        targetPost: TargetPostSnapshot;
      }
    | {
        authorAddress: Address;
        context: "createPost";
        feedAddress: Address;
        postId: string;
      }
): IndexedPublicationForSocialPaymentFee => {
  if (input.context === "repost") {
    return {
      __typename: "Repost",
      id: input.postId,
      repostOf: {
        __typename: "Post",
        author: input.targetPost.author,
        feed: input.targetPost.feed,
        id: "0"
      }
    } as IndexedPublicationForSocialPaymentFee;
  }

  if ("targetPost" in input) {
    const basePost = {
      __typename: "Post",
      author: input.targetPost.author,
      feed: input.targetPost.feed,
      id: input.postId
    } as IndexedPublicationForSocialPaymentFee;

    if (input.reference === "comment" && input.referencedPost) {
      return {
        ...basePost,
        commentOn: buildReferencedPostSnapshot(input.referencedPost)
      } as unknown as IndexedPublicationForSocialPaymentFee;
    }

    if (input.reference === "quote" && input.referencedPost) {
      return {
        ...basePost,
        quoteOf: buildReferencedPostSnapshot(input.referencedPost)
      } as unknown as IndexedPublicationForSocialPaymentFee;
    }

    return basePost;
  }

  return {
    __typename: "Post",
    author: { address: input.authorAddress },
    feed: { address: input.feedAddress },
    id: input.postId
  } as IndexedPublicationForSocialPaymentFee;
};

const resolveCreatePostReference = (
  action: SocialPaymentActionTypeValue
): "comment" | "quote" | undefined => {
  if (action === SocialPaymentActionType.COMMENT) {
    return "comment";
  }

  if (action === SocialPaymentActionType.QT) {
    return "quote";
  }

  return undefined;
};

export const buildIndexedPostStubFromPendingRecord = (
  record: PendingSocialPaymentFeeRecord
): IndexedPublicationForSocialPaymentFee | null => {
  if (!record.feedAddress) {
    return null;
  }

  if (record.publicationContext === "repost" && record.originalAuthor) {
    return buildIndexedPostStubForSocialPaymentFee({
      context: "repost",
      postId: record.postId,
      targetPost: {
        author: { address: record.originalAuthor },
        feed: { address: record.feedAddress }
      } as TargetPostSnapshot
    });
  }

  const reference = resolveCreatePostReference(record.action);

  if (reference && record.originalAuthor) {
    return buildIndexedPostStubForSocialPaymentFee({
      context: "createPost",
      postId: record.postId,
      reference,
      referencedPost: {
        author: { address: record.originalAuthor },
        feed: { address: record.feedAddress }
      },
      targetPost: {
        author: { address: record.lensAccountAddress },
        feed: { address: record.feedAddress }
      } as TargetPostSnapshot
    });
  }

  return buildIndexedPostStubForSocialPaymentFee({
    authorAddress: record.lensAccountAddress,
    context: "createPost",
    feedAddress: record.feedAddress,
    postId: record.postId
  });
};
