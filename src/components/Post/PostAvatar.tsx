import { memo } from "react";
import AccountLink, {
  useAccountLinkViewTransitionSource
} from "@/components/Shared/Account/AccountLink";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { useHomeKeepAliveVisibleWhen } from "@/context/HomeKeepAliveContext";
import { useProfileKeepAliveVisibleWhen } from "@/context/ProfileKeepAliveContext";
import getAvatar from "@/helpers//getAvatar";
import { isRepost } from "@/helpers//postHelpers";
import cn from "@/helpers/cn";
import { accountViewTransitionName } from "@/helpers/navigation/accountFeedViewTransition";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";
import type { AccountLike } from "@/types/lensFragments";

interface PostAvatarProps {
  timelineItem?: TimelineItemFragment;
  post: AnyPostFragment;
  quoted?: boolean;
}

interface PostAvatarImageProps {
  account: AccountLike;
  quoted: boolean;
}

const PostAvatarImage = ({ account, quoted }: PostAvatarImageProps) => {
  const isViewTransitionSource = useAccountLinkViewTransitionSource();
  const isHomeVisible = useHomeKeepAliveVisibleWhen(isViewTransitionSource);
  const isProfileVisible = useProfileKeepAliveVisibleWhen(
    isViewTransitionSource
  );
  const canShareAvatar =
    !quoted && isViewTransitionSource && isHomeVisible && isProfileVisible;

  const displayName =
    account.metadata?.name?.trim() || account.username?.localName?.trim() || "";
  const initial = displayName
    ? displayName.charAt(0).toLocaleUpperCase("tr")
    : "?";

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-avatar bg-surface-inset font-semibold text-text-secondary transition-opacity duration-150 ease-standard hover:opacity-90",
        "after:pointer-events-none after:absolute after:inset-0 after:z-raised after:rounded-avatar after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]",
        quoted ? "size-6 text-xs" : "size-9 text-sm md:size-11"
      )}
    >
      <span aria-hidden>{initial}</span>
      <AvatarImage
        alt=""
        className={cn(
          "absolute inset-0 size-full",
          "z-raised cursor-pointer rounded-avatar bg-surface-inset"
        )}
        height={quoted ? 25 : 44}
        loading="lazy"
        src={getAvatar(account)}
        style={
          canShareAvatar
            ? { viewTransitionName: accountViewTransitionName(account.address) }
            : undefined
        }
        width={quoted ? 25 : 44}
      />
    </span>
  );
};

const PostAvatar = ({
  timelineItem,
  post,
  quoted = false
}: PostAvatarProps) => {
  const targetPost = isRepost(post) ? post?.repostOf : post;
  const rootPost = timelineItem ? timelineItem?.primary : targetPost;
  const account = timelineItem ? rootPost.author : targetPost.author;

  return (
    <AccountLink
      account={account}
      aria-hidden
      className="contents"
      tabIndex={-1}
    >
      <PostAvatarImage account={account} quoted={quoted} />
    </AccountLink>
  );
};

export default memo(PostAvatar);
