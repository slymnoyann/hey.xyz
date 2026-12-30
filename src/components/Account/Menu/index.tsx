import { Menu, MenuButton } from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { Fragment, useCallback, useRef } from "react";
import GiftPremium from "@/components/Account/Menu/GiftPremium";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileActionMenuClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useAutoOpenMenu } from "@/hooks/useAutoOpenMenu";
import type { LazyMenuProps } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useGiftPremiumModalStore } from "@/store/non-persisted/modal/useGiftPremiumModalStore";
import { useTipModalStore } from "@/store/non-persisted/modal/useTipModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Block from "./Block";
import CopyLink from "./CopyLink";
import Mute from "./Mute";
import Report from "./Report";
import Tip from "./Tip";
import ViewOnExplorer from "./ViewOnExplorer";

export interface AccountMenuProps extends LazyMenuProps {
  account: AccountFragment;
  showTip?: boolean;
}

const AccountMenu = ({
  account,
  autoOpen = false,
  showTip = false
}: AccountMenuProps) => {
  const { t } = useLocale();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useAutoOpenMenu(buttonRef, autoOpen);
  const { currentAccount } = useAccountStore();
  const { setShowTipModal } = useTipModalStore();
  const { setShowGiftPremiumModal } = useGiftPremiumModalStore();
  const isOtherAccount =
    Boolean(currentAccount) && currentAccount?.address !== account.address;
  const canShowTip = showTip && isOtherAccount;

  const handleOpenTipModal = useCallback(() => {
    void preloadWeb3Provider();
    setShowTipModal(true, { account });
  }, [account, setShowTipModal]);

  const handleOpenGiftPremiumModal = useCallback(() => {
    void preloadWeb3Provider();
    setShowGiftPremiumModal(true, account);
  }, [account, setShowGiftPremiumModal]);

  return (
    <Menu as="div" className="relative">
      {({ close, open }) => (
        <>
          <MenuButton as={Fragment}>
            <button
              aria-label={t("account.menu.more")}
              className={profileActionMenuClassName}
              onClick={(e) => {
                stopEventPropagation(e);
                hapticSelection();
                umami.track("open_account_menu");
              }}
              ref={buttonRef}
              type="button"
            >
              <EllipsisHorizontalIcon className="size-icon-lg text-text-secondary" />
            </button>
          </MenuButton>
          <OverflowMenuItems
            close={close}
            dropdownClassName={cn(
              "z-menu mt-2 w-max min-w-48 max-w-72 origin-top-right focus:outline-hidden",
              SURFACE_FLOAT_DROPDOWN_CLASS
            )}
            open={open}
          >
            <CopyLink account={account} />
            <ViewOnExplorer account={account} />
            {canShowTip ? <Tip onSelect={handleOpenTipModal} /> : null}
            {isOtherAccount ? (
              <GiftPremium onSelect={handleOpenGiftPremiumModal} />
            ) : null}
            {isOtherAccount ? (
              <>
                <Block account={account} />
                <Mute account={account} />
                <Report account={account} />
              </>
            ) : null}
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default AccountMenu;
