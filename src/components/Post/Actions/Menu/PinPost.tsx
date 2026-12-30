import { MenuItem } from "@headlessui/react";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import { PinIconFilled } from "@/components/Shared/Icons/PinIconFilled";
import { PinIconOutline } from "@/components/Shared/Icons/PinIconOutline";
import cn from "@/helpers/cn";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { usePinnedProfilePostId } from "@/hooks/usePinnedProfilePost";
import type { PostFragment } from "@/indexer/generated";
import { usePinPostModalStore } from "@/store/non-persisted/modal/usePinPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface PinPostProps {
  post: PostFragment;
}

const PinPost = ({ post }: PinPostProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowPinPostModal } = usePinPostModalStore();
  const authorAddress = post.author?.address;
  const feedAddress = post.feed?.address;
  const isOwner = currentAccount?.address === authorAddress;
  const { pinnedPostId } = usePinnedProfilePostId(authorAddress, {
    enabled: isOwner && Boolean(feedAddress)
  });
  const isPinned = Boolean(pinnedPostId) && pinnedPostId === post.id;

  if (!isOwner || !feedAddress) {
    return null;
  }

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        void preloadWeb3Provider();
        umami.track(isPinned ? "unpin_post" : "pin_post");
        setShowPinPostModal(true, post, isPinned);
      }}
    >
      {isPinned ? (
        <PinIconFilled className="size-icon-sm shrink-0" />
      ) : (
        <PinIconOutline className="size-icon-sm shrink-0" />
      )}
      <div>{isPinned ? t("post.menu.unpin") : t("post.menu.pin")}</div>
    </MenuItem>
  );
};

export default PinPost;
