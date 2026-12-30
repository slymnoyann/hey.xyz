import { MenuItem } from "@headlessui/react";
import type { MouseEvent } from "react";
import { TipIcon } from "@/components/Shared/Icons/TipIcon";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface TipProps {
  onSelect: () => void;
}

const Tip = ({ onSelect }: TipProps) => {
  const { t } = useLocale();

  const handleOpenTip = (event: MouseEvent) => {
    stopEventPropagation(event);
    hapticSelection();
    umami.track("open_tip_menu");
    onSelect();
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={handleOpenTip}
    >
      <TipIcon className="size-icon-sm text-text-secondary" />
      <div>{t("common.accessibility.tip")}</div>
    </MenuItem>
  );
};

export default Tip;
