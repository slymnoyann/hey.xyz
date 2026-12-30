import { MenuItem } from "@headlessui/react";
import { FlagIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useReportAccountModalStore } from "@/store/non-persisted/modal/useReportAccountModalStore";

interface ReportProps {
  account: AccountFragment;
}

const Report = ({ account }: ReportProps) => {
  const { t } = useLocale();
  const { setShowReportAccountModal } = useReportAccountModalStore();

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={() => {
        hapticSelection();
        umami.track("open_report_account");
        setShowReportAccountModal(true, account);
      }}
    >
      <FlagIcon className="size-icon-sm" />
      <div>{t("account.menu.report")}</div>
    </MenuItem>
  );
};

export default Report;
