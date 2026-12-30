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
import AddRemoveAdmin from "./AddRemoveAdmin";
import BanMember from "./Ban";
import KickMember from "./Kick";

interface AdminActionsProps {
  account: AccountFragment;
  admins: string[] | undefined;
  group: GroupFragment;
}

const AdminActions = ({ account, admins, group }: AdminActionsProps) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentAccount } = useAccountStore();

  const permissions = useMemo(() => {
    const isOwner = isSameAddress(group.owner, currentAccount?.address);
    const isGroupAdmin = Boolean(
      admins?.some((admin) => isSameAddress(admin, currentAccount?.address))
    );
    const isTargetOwner = isSameAddress(group.owner, account.address);
    const isTargetSelf = isSameAddress(
      currentAccount?.address,
      account.address
    );
    const isTargetAdmin = Boolean(
      admins?.some((admin) => isSameAddress(admin, account.address))
    );

    return {
      // Non-owner admins can only manage regular members.
      canActOnTarget:
        !isTargetOwner && !isTargetSelf && (isOwner || !isTargetAdmin),
      canManageAdmins: isOwner,
      canManageMembers: isOwner || isGroupAdmin,
      isTargetOwner,
      isTargetSelf
    };
  }, [account.address, admins, currentAccount?.address, group.owner]);

  if (!permissions.canManageMembers || !permissions.canActOnTarget) {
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
            {permissions.canManageAdmins ? (
              <>
                <AddRemoveAdmin
                  account={account}
                  admins={admins}
                  groupAddress={group.address}
                  isSubmitting={isSubmitting}
                  setIsSubmitting={setIsSubmitting}
                />
                <div className="divider" />
              </>
            ) : null}
            <KickMember
              account={account}
              groupAddress={group.address}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
            <BanMember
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
