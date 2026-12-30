import { useLocation } from "react-router";
import AccountLink from "@/components/Shared/Account/AccountLink";
import Tooltip from "@/components/Shared/UI/Tooltip";
import {
  accountMatchesProfileRoute,
  parseProfileRouteParams
} from "@/helpers/accountMatchesProfileRoute";
import cn from "@/helpers/cn";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import AnimatedIcon, { useNavIconPlayback } from "./AnimatedIcon";
import {
  NAV_ICON_BOX,
  NAV_ITEM_LABEL,
  NAV_ITEM_LINK,
  NAV_RAIL_SLOT
} from "./navIconStyles";
import {
  getNavRailIconOpticalClass,
  NAV_RAIL_ICON_BOX_CLASS
} from "./navRailIconOptics";

const SignedAccount = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const profileRoute = parseProfileRouteParams(pathname);
  const isOwnProfile = Boolean(
    currentAccount &&
      profileRoute &&
      accountMatchesProfileRoute(currentAccount, profileRoute)
  );
  const { iconRef, playFromFocus, playFromPointer } =
    useNavIconPlayback(isOwnProfile);

  if (!currentAccount) {
    return null;
  }

  const title = t("navbar.profile");

  const handleProfileClick = () => {
    hapticSelection();
  };

  return (
    <Tooltip className={NAV_RAIL_SLOT} collapsedOnly content={title}>
      <AccountLink
        account={currentAccount as AccountFragment}
        aria-current={isOwnProfile ? "page" : undefined}
        aria-label={title}
        className={NAV_ITEM_LINK}
        onClick={handleProfileClick}
        onFocus={playFromFocus}
        onPointerEnter={playFromPointer}
      >
        <span className={NAV_ICON_BOX}>
          <AnimatedIcon name="profile" ref={iconRef}>
            <img
              alt=""
              className={cn(
                NAV_RAIL_ICON_BOX_CLASS,
                "shrink-0 rounded-avatar bg-surface-inset object-cover",
                isOwnProfile
                  ? "ring-[1.5px] ring-brand-500"
                  : "ring-1 ring-border-strong",
                getNavRailIconOpticalClass("profile")
              )}
              data-part="avatar"
              height={24}
              src={getAvatar(currentAccount)}
              style={{ transformOrigin: "center" }}
              width={24}
            />
          </AnimatedIcon>
        </span>
        <span className={NAV_ITEM_LABEL}>{title}</span>
      </AccountLink>
    </Tooltip>
  );
};

export default SignedAccount;
