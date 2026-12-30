import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { normalizeMentionsForShare } from "@/helpers/normalizeMentionsForShare";
import type { PostFragment } from "@/indexer/generated";
import type { AccountLike } from "@/types/lensFragments";
import getAccount from "./getAccount";
import getAvatar from "./getAvatar";
import getPostData from "./getPostData";
import type { GuestAuthActionKind, GuestAuthIntent } from "./guestAuthIntent";

const PREVIEW_LENGTH = 96;

const trimForPreview = (text: string): string =>
  truncatePlainTextForShare(text, PREVIEW_LENGTH);

/**
 * The row under the sign-in title: whose post the action was aimed at. Without
 * it the dialog is anonymous, which is exactly the complaint that started this
 * work.
 */
export const buildPostAuthIntent = (
  post: PostFragment,
  action: GuestAuthActionKind
): GuestAuthIntent => {
  const account = getAccount(post.author);
  const rawContent = getPostData(post.metadata)?.content ?? "";
  const content = normalizeMentionsForShare(
    markdownToPlainText(rawContent),
    post.mentions
  );
  const previewText =
    trimForPreview(content) || `@${account.username || account.name}`;

  return {
    action,
    postId: post.id,
    postSlug: post.slug,
    preview: {
      avatar: getAvatar(post.author),
      name: account.name,
      text: previewText
    }
  };
};

export const buildAccountAuthIntent = (
  account: AccountLike,
  action: GuestAuthActionKind = "follow"
): GuestAuthIntent => {
  const accountInfo = getAccount(account);
  const metadata = account.metadata as
    | { bio?: string | null }
    | null
    | undefined;
  const bio = markdownToPlainText(metadata?.bio ?? "");

  return {
    accountAddress: account.address,
    accountName: accountInfo.username || accountInfo.name,
    action,
    preview: {
      avatar: getAvatar(account),
      name: accountInfo.name,
      text:
        trimForPreview(bio) || `@${accountInfo.username || accountInfo.name}`
    }
  };
};
