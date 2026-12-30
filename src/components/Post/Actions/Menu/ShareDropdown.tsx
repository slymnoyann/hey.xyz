import { Menu, MenuButton } from "@headlessui/react";
import { ArrowUpOnSquareIcon } from "@heroicons/react/24/outline";
import { type MouseEvent as ReactMouseEvent, useCallback, useRef } from "react";
import {
  getPostActionChipCircleClassName,
  isPostActionChipChrome,
  type PostActionChrome,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import ShareChannelList from "@/components/Shared/Share/ShareChannelList";
import { SHARE_MENU_ITEMS_CLASS } from "@/components/Shared/Share/shareMenuChrome";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useAutoOpenMenu } from "@/hooks/useAutoOpenMenu";
import type { LazyMenuProps } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import useSharePost from "@/hooks/useSharePost";
import type { PostFragment } from "@/indexer/generated";

export interface ShareDropdownProps extends LazyMenuProps {
  chrome?: PostActionChrome;
  post: PostFragment;
  showCount?: boolean;
}

const ShareDropdown = ({
  autoOpen = false,
  chrome = "default",
  post,
  showCount = false
}: ShareDropdownProps) => {
  const { t } = useLocale();
  const { channels, shareViaChannel, supportsNativeShare, tryNativeShare } =
    useSharePost(post);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useAutoOpenMenu(buttonRef, autoOpen);

  const iconClassName = resolvePostActionIconClassName(chrome, showCount);
  const isChipChrome = isPostActionChipChrome(chrome);

  const handleShareButtonClick = useCallback(
    async (event: ReactMouseEvent<HTMLElement>, close: () => void) => {
      stopEventPropagation(event);
      hapticSelection();
      umami.track("open_external_share_menu");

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

  return (
    <Menu as="div" className={isChipChrome ? "flex h-full w-full" : "relative"}>
      {({ close, open }) => (
        <>
          <MenuButton
            aria-haspopup="menu"
            aria-label={t("post.menu.shareAria")}
            className={getPostActionChipCircleClassName(chrome, "share")}
            onClick={(event) => void handleShareButtonClick(event, close)}
            ref={buttonRef}
            title={t("post.menu.share")}
          >
            <ArrowUpOnSquareIcon aria-hidden className={iconClassName} />
          </MenuButton>
          <OverflowMenuItems
            close={close}
            dropdownClassName={cn(
              SHARE_MENU_ITEMS_CLASS,
              chrome === "reels" && "dark z-menu-overlay text-text-primary"
            )}
            open={open}
            sheetClassName={
              chrome === "reels" ? "dark text-text-primary" : undefined
            }
          >
            <ShareChannelList channels={channels} onSelect={shareViaChannel} />
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default ShareDropdown;
