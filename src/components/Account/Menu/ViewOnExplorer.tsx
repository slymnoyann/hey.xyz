import { MenuItem } from "@headlessui/react";
import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { BLOCK_EXPLORER_URL } from "@/data/constants";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";

interface ViewOnExplorerProps {
  account: AccountFragment;
}

const ViewOnExplorer = ({ account }: ViewOnExplorerProps) => {
  const { t } = useLocale();
  const explorerUrl = `${BLOCK_EXPLORER_URL}/address/${account.address}`;

  return (
    <MenuItem
      as="a"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      href={explorerUrl}
      onClick={(event) => {
        stopEventPropagation(event);
        hapticSelection();
        umami.track("view_account_on_explorer");
      }}
      rel="noreferrer noopener"
      target="_blank"
    >
      <ArrowTopRightOnSquareIcon className="size-icon-sm" />
      <div>{t("account.menu.viewOnExplorer")}</div>
    </MenuItem>
  );
};

export default ViewOnExplorer;
