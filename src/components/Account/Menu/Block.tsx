import { MenuItem } from "@headlessui/react";
import { NoSymbolIcon } from "@heroicons/react/24/outline";
import { type MouseEvent, useCallback } from "react";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";

const menuItemClassName = ({ focus }: { focus: boolean }) =>
  cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName);

interface BlockProps {
  account: AccountFragment;
}

const Block = ({ account }: BlockProps) => {
  const { locale, t } = useLocale();
  const { setShowBlockOrUnblockAlert } = useBlockAlertStore();
  const isBlockedByMe = account.operations?.isBlockedByMe;
  const username = getAccount(account).username;
  const handle =
    username.startsWith("@") || username.startsWith("#")
      ? username
      : `@${username}`;
  const label =
    locale === "tr"
      ? isBlockedByMe
        ? `${handle} engelini kaldır`
        : `${handle} hesabını engelle`
      : `${isBlockedByMe ? t("account.menu.unblock") : t("account.menu.block")} ${handle}`;

  const handleClick = useCallback(
    (event: MouseEvent) => {
      stopEventPropagation(event);
      hapticSelection();
      umami.track(isBlockedByMe ? "open_unblock" : "open_block");
      setShowBlockOrUnblockAlert(true, account);
    },
    [account, setShowBlockOrUnblockAlert, isBlockedByMe]
  );

  return (
    <MenuItem as="div" className={menuItemClassName} onClick={handleClick}>
      <NoSymbolIcon className="size-icon-sm shrink-0" />
      <div className="truncate">{label}</div>
    </MenuItem>
  );
};

export default Block;
