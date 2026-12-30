import type {
  AccountFragment,
  AccountLiteFragment,
  FeedPostMetadataFragment,
  NotificationAccountFragment,
  NotificationPostMetadataFragment,
  PostMetadataFragment
} from "@/indexer/generated";

export type PostMetadataLike =
  | FeedPostMetadataFragment
  | NotificationPostMetadataFragment
  | PostMetadataFragment;

export type AccountLike = AccountFragment | AccountLiteFragment;

export type FollowableAccount = AccountFragment | NotificationAccountFragment;

export const hasFollowOperations = (
  account: AccountLike
): account is FollowableAccount => "operations" in account;
