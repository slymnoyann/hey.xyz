import { MenuItem } from "@headlessui/react";
import { NoSymbolIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface BannedProps {
  setShowModal: (show: boolean) => void;
}

const Banned = ({ setShowModal }: BannedProps) => {
  const { t } = useLocale();

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        hapticSelection();
        setShowModal(true);
      }}
    >
      <div className="flex items-center space-x-2">
        <NoSymbolIcon className="size-icon-sm" />
        <div>{t("group.menu.bannedAccounts")}</div>
      </div>
    </MenuItem>
  );
};

export default Banned;
