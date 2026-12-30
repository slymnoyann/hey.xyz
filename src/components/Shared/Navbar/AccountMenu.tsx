import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  EllipsisHorizontalCircleIcon,
  EllipsisHorizontalIcon,
  LanguageIcon
} from "@heroicons/react/24/outline";
import { Link, useLocation } from "react-router";
import Logout from "@/components/Shared/Navbar/NavItems/Logout";
import Settings from "@/components/Shared/Navbar/NavItems/Settings";
import SwitchAccount from "@/components/Shared/Navbar/NavItems/SwitchAccount";
import ThemeSwitch from "@/components/Shared/Navbar/NavItems/ThemeSwitch";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import NavbarRailIcon from "./NavbarRailIcon";
import {
  NAV_ICON_BOX,
  NAV_ITEM_LABEL,
  NAV_ITEM_LINK,
  NAV_RAIL_SLOT
} from "./navIconStyles";
import { NAV_SETTINGS_ICON } from "./navItems.config";

const preloadSwitchAccountsChunk = (): void => {
  void import("@/components/Shared/Account/SwitchAccounts");
};

export const NavbarSettingsLink = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const isSettingsActive = pathname.startsWith("/settings");

  if (!currentAccount) {
    return null;
  }

  return (
    <Tooltip
      className={NAV_RAIL_SLOT}
      collapsedOnly
      content={t("navbar.settings")}
    >
      <Link
        aria-current={isSettingsActive ? "page" : undefined}
        aria-label={t("navbar.settings")}
        className={NAV_ITEM_LINK}
        onClick={() => hapticSelection()}
        to="/settings"
      >
        <NavbarRailIcon
          iconKey={NAV_SETTINGS_ICON.iconKey}
          isActive={isSettingsActive}
          outline={NAV_SETTINGS_ICON.outline}
          solid={NAV_SETTINGS_ICON.solid}
        />
        <span className={NAV_ITEM_LABEL}>{t("navbar.settings")}</span>
      </Link>
    </Tooltip>
  );
};

const AccountMenu = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const isSettingsActive = pathname.startsWith("/settings");
  const isLoggedIn = Boolean(currentAccount);

  const handleGuestSettingsClick = () => {
    hapticSelection();
    setShowAuthModal(true, "login");
  };

  const handleOpenAccountMenu = () => {
    hapticSelection();
  };

  if (isLoggedIn && currentAccount) {
    const accountInfo = getAccount(currentAccount);
    const menuLabel = t("account.menu.more");

    return (
      <Menu as="div" className={NAV_RAIL_SLOT}>
        {({ close, open }) => (
          <>
            <Tooltip
              className={NAV_RAIL_SLOT}
              collapsedOnly
              content={menuLabel}
            >
              <MenuButton
                aria-label={menuLabel}
                className={cn(
                  "group flex shrink-0 items-center outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
                  "nav-collapsed:size-11 nav-collapsed:justify-center nav-collapsed:rounded-control",
                  "nav-expanded:min-h-12 nav-expanded:w-full nav-expanded:min-w-0 nav-expanded:gap-2.5 nav-expanded:rounded-full nav-expanded:px-2.5 nav-expanded:py-1.5 nav-expanded:text-left",
                  open && "bg-surface-hover"
                )}
                onClick={handleOpenAccountMenu}
                onMouseEnter={preloadSwitchAccountsChunk}
              >
                <span className="nav-expanded:flex hidden min-w-0 flex-1 items-center gap-2.5">
                  <AvatarImage
                    alt=""
                    className="size-9 shrink-0 rounded-avatar border border-border-default bg-surface-inset object-cover"
                    height={36}
                    src={getAvatar(currentAccount)}
                    width={36}
                  />
                  <span className="min-w-0 flex-1" translate="no">
                    <span className="block truncate font-bold text-sm text-text-primary leading-tight">
                      {accountInfo.name}
                    </span>
                    <span className="block truncate text-text-secondary text-xs leading-tight">
                      @{accountInfo.username}
                    </span>
                  </span>
                  <EllipsisHorizontalIcon
                    aria-hidden
                    className="size-icon-sm shrink-0 text-text-secondary transition-colors group-hover:text-text-primary"
                  />
                </span>
                <span className={cn(NAV_ICON_BOX, "nav-expanded:hidden")}>
                  <EllipsisHorizontalCircleIcon
                    aria-hidden
                    className={cn(
                      "size-icon-xl shrink-0 -translate-y-0.5 stroke-[1.5] transition-colors duration-200",
                      open
                        ? "text-text-primary"
                        : "text-text-secondary group-hover:text-text-primary group-focus-visible:text-text-primary"
                    )}
                  />
                </span>
              </MenuButton>
            </Tooltip>
            <OverflowMenuItems
              anchor="top start"
              close={close}
              dropdownClassName={cn(
                "z-menu mb-2 w-[264px] origin-bottom-left rounded-control border border-border-default p-1.5",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              open={open}
              origin="bottom-left"
            >
              <div className="mb-1.5 px-1 pt-0.5">
                <ThemeSwitch />
              </div>
              <div className="divider my-1" />
              <MenuItem
                as="div"
                className={({ focus }) =>
                  cn({ "dropdown-active": focus }, "rounded-well")
                }
              >
                <SwitchAccount />
              </MenuItem>
              <MenuItem>
                {({ focus }) => (
                  <Link
                    className={cn(
                      { "dropdown-active": focus },
                      "flex min-h-10 w-full items-center gap-2.5 rounded-well px-3 py-2 text-left text-sm text-text-primary transition-colors"
                    )}
                    onClick={() => {
                      hapticSelection();
                      close();
                    }}
                    to="/settings/language"
                  >
                    <LanguageIcon
                      aria-hidden
                      className="size-icon-sm shrink-0 text-text-secondary"
                    />
                    <span className="truncate">{t("language.title")}</span>
                  </Link>
                )}
              </MenuItem>
              <div className="divider my-1" />
              <MenuItem
                as="div"
                className={({ focus }) =>
                  cn({ "dropdown-active": focus }, "rounded-well")
                }
              >
                <Logout />
              </MenuItem>
            </OverflowMenuItems>
          </>
        )}
      </Menu>
    );
  }

  return (
    <Menu as="div" className={NAV_RAIL_SLOT}>
      {({ close, open }) => (
        <>
          <Tooltip
            className={NAV_RAIL_SLOT}
            collapsedOnly
            content={t("navbar.settings")}
          >
            <MenuButton
              aria-current={isSettingsActive ? "page" : undefined}
              aria-label={t("navbar.settings")}
              className={cn(NAV_ITEM_LINK, open && "bg-surface-hover")}
              onClick={handleOpenAccountMenu}
            >
              <NavbarRailIcon
                iconKey={NAV_SETTINGS_ICON.iconKey}
                isActive={isSettingsActive}
                outline={NAV_SETTINGS_ICON.outline}
                solid={NAV_SETTINGS_ICON.solid}
              />
              <span className={NAV_ITEM_LABEL}>{t("navbar.settings")}</span>
            </MenuButton>
          </Tooltip>
          <OverflowMenuItems
            anchor="top start"
            close={close}
            dropdownClassName={cn(
              "z-menu mb-2 w-[264px] origin-bottom-left rounded-control border border-border-default p-1.5",
              SURFACE_FLOAT_DROPDOWN_CLASS
            )}
            open={open}
            origin="bottom-left"
          >
            <div className="mb-1.5 px-1 pt-0.5">
              <ThemeSwitch />
            </div>
            <div className="divider my-1" />
            <MenuItem
              as="button"
              className={({ focus }: { focus: boolean }) =>
                cn(
                  { "dropdown-active": focus },
                  "flex min-h-10 w-full items-center rounded-well px-3 py-2 text-left"
                )
              }
              onClick={handleGuestSettingsClick}
              type="button"
            >
              <Settings />
            </MenuItem>
            <MenuItem>
              {({ focus }) => (
                <Link
                  className={cn(
                    { "dropdown-active": focus },
                    "flex min-h-10 w-full items-center gap-2.5 rounded-well px-3 py-2 text-left text-sm text-text-primary transition-colors"
                  )}
                  onClick={() => {
                    hapticSelection();
                    close();
                  }}
                  to="/settings/language"
                >
                  <LanguageIcon
                    aria-hidden
                    className="size-icon-sm shrink-0 text-text-secondary"
                  />
                  <span className="truncate">{t("language.title")}</span>
                </Link>
              )}
            </MenuItem>
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default AccountMenu;
