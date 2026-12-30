import { MenuItem } from "@headlessui/react";
import { LinkIcon } from "@heroicons/react/24/outline";
import getAccount from "@/helpers//getAccount";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";

interface CopyLinkProps {
  account: AccountFragment;
}

const CopyLink = ({ account }: CopyLinkProps) => {
  const { t } = useLocale();
  const copyLink = useCopyToClipboard(
    `${location.origin}${getAccount(account).link}`,
    t("account.menu.linkCopied")
  );
  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        hapticSelection();
        umami.track("copy_profile_link");
        copyLink();
      }}
    >
      <LinkIcon className="size-icon-sm" />
      <div>{t("account.menu.copyLink")}</div>
    </MenuItem>
  );
};

export default CopyLink;
