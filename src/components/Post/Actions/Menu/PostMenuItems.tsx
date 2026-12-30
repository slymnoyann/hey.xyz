import { type ReactNode, useCallback } from "react";
import Block from "@/components/Account/Menu/Block";
import GiftPremium from "@/components/Account/Menu/GiftPremium";
import Mute from "@/components/Account/Menu/Mute";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import { openLoginModal } from "@/helpers/openLoginModal";
import { isCommentPost } from "@/helpers/postHelpers";
import type { AccountFragment, PostFragment } from "@/indexer/generated";
import { useGiftPremiumModalStore } from "@/store/non-persisted/modal/useGiftPremiumModalStore";
import { useTipModalStore } from "@/store/non-persisted/modal/useTipModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { hasFollowOperations } from "@/types/lensFragments";
import Collect from "./Collect";
import CopyPostText from "./CopyPostText";
import Delete from "./Delete";
import Edit from "./Edit";
import FollowUnfollow from "./FollowUnfollow";
import HideComment from "./HideComment";
import NotInterested from "./NotInterested";
import PinPost from "./PinPost";
import Report from "./Report";
import Tip from "./Tip";
import TranslatePost from "./TranslatePost";

/**
 * The items of the post overflow menu, in their own chunk.
 *
 * They pull in follow, block, tip, collect and delete — and through them the
 * wallet and transaction stack. Imported with the menu button, all of it
 * downloaded and evaluated for every post on screen before anyone opened a
 * menu (a third wave of ~30 files on the post page). The button stays in the
 * main graph; this chunk is fetched after the page settles, or as soon as the
 * pointer or focus reaches the button.
 */
interface PostMenuItemsProps {
  extraItems?: ReactNode;
  hideFollow?: boolean;
  post: PostFragment;
}

const PostMenuItems = ({
  extraItems,
  hideFollow = false,
  post
}: PostMenuItemsProps) => {
  const { currentAccount } = useAccountStore();
  const { setShowTipModal } = useTipModalStore();
  const { setShowGiftPremiumModal } = useGiftPremiumModalStore();
  const isOtherAuthor =
    Boolean(currentAccount) && currentAccount?.address !== post.author?.address;
  const canGiftPremium = isOtherAuthor;
  const canShowTip = canGiftPremium;
  const canShowAccountActions =
    isOtherAuthor && post.author && hasFollowOperations(post.author);
  const authorAccount = post.author as AccountFragment | undefined;

  const handleOpenTipModal = useCallback(() => {
    if (!currentAccount) {
      openLoginModal(buildPostAuthIntent(post, "tip"));
      return;
    }

    void preloadWeb3Provider();
    setShowTipModal(true, { post });
  }, [currentAccount, post, setShowTipModal]);

  const handleOpenGiftPremiumModal = useCallback(() => {
    if (!post.author) {
      return;
    }

    void preloadWeb3Provider();
    setShowGiftPremiumModal(true, post.author);
  }, [post.author, setShowGiftPremiumModal]);

  const canEdit =
    post.operations?.canEdit?.__typename === "PostOperationValidationPassed";
  const canCollect = post.actions?.some(
    (action) => action.__typename === "SimpleCollectAction"
  );
  const canHideReply =
    Boolean(currentAccount) &&
    isCommentPost(post) &&
    currentAccount?.address !== post?.author?.address;
  const hasMiddleSection =
    (!hideFollow && canShowAccountActions && Boolean(authorAccount)) ||
    isOtherAuthor ||
    canHideReply ||
    (canShowAccountActions && Boolean(authorAccount));

  return (
    <>
      {extraItems ? (
        <>
          {extraItems}
          <div className="divider" />
        </>
      ) : null}
      {canShowTip ? <Tip onSelect={handleOpenTipModal} /> : null}
      {canGiftPremium ? (
        <GiftPremium onSelect={handleOpenGiftPremiumModal} />
      ) : null}
      {canCollect ? <Collect post={post} /> : null}
      <CopyPostText post={post} />
      <TranslatePost post={post} />
      {hasMiddleSection ? <div className="divider" /> : null}
      {!hideFollow && canShowAccountActions && authorAccount ? (
        <FollowUnfollow account={authorAccount} />
      ) : null}
      {isOtherAuthor ? <NotInterested post={post} /> : null}
      {currentAccount ? <HideComment post={post} /> : null}
      {canShowAccountActions && authorAccount ? (
        <>
          <Mute account={authorAccount} />
          <Block account={authorAccount} />
        </>
      ) : null}
      <div className="divider" />
      {currentAccount?.address === post?.author?.address ? (
        <>
          <PinPost post={post} />
          {canEdit ? <Edit post={post} /> : null}
          <Delete post={post} />
        </>
      ) : (
        <Report post={post} />
      )}
    </>
  );
};

export default PostMenuItems;
