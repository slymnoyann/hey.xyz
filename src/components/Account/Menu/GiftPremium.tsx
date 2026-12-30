import { MenuItem } from "@headlessui/react";
import { GiftIcon } from "@heroicons/react/24/outline";
import type { MouseEvent } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface GiftPremiumProps {
  onSelect: () => void;
}

const GiftPremium = ({ onSelect }: GiftPremiumProps) => {
  const { t } = useLocale();

  const handleOpenGiftPremium = (event: MouseEvent) => {
    stopEventPropagation(event);
    hapticSelection();
    umami.track("open_gift_premium_menu");
    onSelect();
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={handleOpenGiftPremium}
    >
      <GiftIcon className="size-icon-sm text-text-secondary" />
      <div>{t("premium.gift.title")}</div>
    </MenuItem>
  );
};

export default GiftPremium;
