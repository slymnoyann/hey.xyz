import { Menu, MenuButton } from "@headlessui/react";
import { ArrowUpOnSquareIcon } from "@heroicons/react/24/outline";
import { type MouseEvent as ReactMouseEvent, useCallback } from "react";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import ShareChannelList from "@/components/Shared/Share/ShareChannelList";
import { SHARE_MENU_ITEMS_CLASS } from "@/components/Shared/Share/shareMenuChrome";
import { hapticSelection } from "@/helpers/haptics";
import { profileActionMenuClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import useShareGroup from "@/hooks/useShareGroup";
import type { GroupFragment } from "@/indexer/generated";

interface ShareProps {
  group: GroupFragment;
}

const Share = ({ group }: ShareProps) => {
  const { t } = useLocale();
  const { channels, shareViaChannel, supportsNativeShare, tryNativeShare } =
    useShareGroup(group);

  const handleShareButtonClick = useCallback(
    async (event: ReactMouseEvent<HTMLElement>, close: () => void) => {
      stopEventPropagation(event);
      hapticSelection();
      umami.track("open_group_share_menu");

      if (!supportsNativeShare) {
        return;
      }

      const outcome = await tryNativeShare();

      if (outcome === "shared" || outcome === "aborted") {
        close();
      }
    },
    [supportsNativeShare, tryNativeShare]
  );

  const handleMenuChannelSelect = useCallback(
    (channelId: (typeof channels)[number]["id"]) => {
      shareViaChannel(channelId);
    },
    [shareViaChannel]
  );

  return (
    <Menu as="div" className="relative">
      {({ close, open }) => (
        <>
          <MenuButton
            aria-haspopup="menu"
            aria-label={t("group.share.aria")}
            className={profileActionMenuClassName}
            onClick={(event) => void handleShareButtonClick(event, close)}
          >
            <ArrowUpOnSquareIcon
              aria-hidden
              className="size-icon-lg text-text-secondary"
            />
          </MenuButton>
          <OverflowMenuItems
            close={close}
            dropdownClassName={SHARE_MENU_ITEMS_CLASS}
            open={open}
          >
            <ShareChannelList
              channels={channels}
              onSelect={handleMenuChannelSelect}
            />
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default Share;
