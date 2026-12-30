import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  Cog6ToothIcon,
  EllipsisHorizontalIcon
} from "@heroicons/react/24/outline";
import { Fragment, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import isSameAddress from "@/helpers/isSameAddress";
import {
  profileActionMenuClassName,
  profileOverflowMenuItemClassName
} from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { GroupFragment } from "@/indexer/generated";
import { PageSize, useAdminsForQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Banned from "./Banned";
import BannedList from "./Banned/List";

interface GroupMenuProps {
  group: GroupFragment;
}

const GroupMenu = ({ group }: GroupMenuProps) => {
  const { t } = useLocale();
  const [showBannedModal, setShowBannedModal] = useState(false);
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();

  const { data: admins } = useAdminsForQuery({
    skip: !currentAccount?.address || !group.address,
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  const { isOwner, canManageMembers } = useMemo(() => {
    const owner = isSameAddress(group.owner, currentAccount?.address);
    const isGroupAdmin = Boolean(
      admins?.adminsFor.items.some((item) =>
        isSameAddress(item.account.address, currentAccount?.address)
      )
    );

    return {
      canManageMembers: owner || isGroupAdmin,
      isOwner: owner
    };
  }, [admins?.adminsFor.items, currentAccount?.address, group.owner]);

  if (!canManageMembers) {
    return null;
  }

  return (
    <>
      <Menu as="div" className="relative">
        {({ close, open }) => (
          <>
            <MenuButton as={Fragment}>
              <button
                aria-label={t("group.menu.more")}
                className={profileActionMenuClassName}
                onClick={(event) => {
                  stopEventPropagation(event);
                  hapticSelection();
                }}
                type="button"
              >
                <EllipsisHorizontalIcon className="size-icon-lg text-text-secondary" />
              </button>
            </MenuButton>
            <OverflowMenuItems
              close={close}
              dropdownClassName={cn(
                "mt-2 w-48 origin-top-right rounded-control border border-border-default focus:outline-hidden",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              open={open}
            >
              {isOwner ? (
                <MenuItem
                  as="div"
                  className={({ focus }) =>
                    cn(
                      { "dropdown-active": focus },
                      profileOverflowMenuItemClassName
                    )
                  }
                  onClick={() => {
                    hapticSelection();
                    navigate(`/g/${group.address}/settings`);
                  }}
                >
                  <div className="flex items-center space-x-2">
                    <Cog6ToothIcon className="size-icon-sm" />
                    <div>{t("group.menu.settings")}</div>
                  </div>
                </MenuItem>
              ) : null}
              <Banned setShowModal={setShowBannedModal} />
            </OverflowMenuItems>
          </>
        )}
      </Menu>
      <Modal
        onClose={() => setShowBannedModal(false)}
        show={showBannedModal}
        title={t("group.menu.bannedAccounts")}
      >
        <BannedList group={group} />
      </Modal>
    </>
  );
};

export default GroupMenu;
