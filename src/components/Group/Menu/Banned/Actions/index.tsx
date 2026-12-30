import { Menu, MenuButton } from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { Fragment, useMemo, useState } from "react";
import Loader from "@/components/Shared/Loader";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import isSameAddress from "@/helpers/isSameAddress";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { ICON_TOUCH_TARGET_CLASS } from "@/helpers/touchTargetStyles";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment, GroupFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import UnbanAccount from "./Unban";

interface AdminActionsProps {
  account: AccountFragment;
  admins?: string[];
  group: GroupFragment;
}

const AdminActions = ({ account, admins, group }: AdminActionsProps) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentAccount } = useAccountStore();

  const canManageBanned = useMemo(() => {
    const isOwner = isSameAddress(group.owner, currentAccount?.address);
    const isGroupAdmin = Boolean(
      admins?.some((admin) => isSameAddress(admin, currentAccount?.address))
    );

    return isOwner || isGroupAdmin;
  }, [admins, currentAccount?.address, group.owner]);

  if (!canManageBanned) {
    return null;
  }

  if (isSubmitting) {
    return <Loader small />;
  }

  return (
    <Menu as="div" className="relative">
      {({ close, open }) => (
        <>
          <MenuButton as={Fragment}>
            <button
              aria-label={t("group.menu.more")}
              className={cn(ICON_TOUCH_TARGET_CLASS, ICON_MUTED_HOVER_CLASS)}
              onClick={stopEventPropagation}
              type="button"
            >
              <EllipsisHorizontalIcon className="size-icon-lg text-text-secondary" />
            </button>
          </MenuButton>
          <OverflowMenuItems
            close={close}
            dropdownClassName={cn(
              "z-menu-modal mt-2 w-48 origin-top-right rounded-control border border-border-default focus:outline-hidden",
              SURFACE_FLOAT_DROPDOWN_CLASS
            )}
            modal={false}
            open={open}
          >
            <UnbanAccount
              account={account}
              groupAddress={group.address}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default AdminActions;
