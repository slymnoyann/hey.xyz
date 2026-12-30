import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  BellIcon,
  BookmarkIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  Cog6ToothIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  TrophyIcon,
  UserGroupIcon,
  UserPlusIcon,
  WalletIcon
} from "@heroicons/react/24/outline";
import {
  ArrowsRightLeftIcon as ArrowsRightLeftIconSolid,
  ArrowTrendingUpIcon as ArrowTrendingUpIconSolid,
  BellIcon as BellIconSolid,
  BookmarkIcon as BookmarkIconSolid,
  ChatBubbleLeftRightIcon as ChatBubbleLeftRightIconSolid,
  CheckBadgeIcon as CheckBadgeIconSolid,
  Cog6ToothIcon as Cog6ToothIconSolid,
  HomeIcon as HomeIconSolid,
  MagnifyingGlassIcon as MagnifyingGlassIconSolid,
  TrophyIcon as TrophyIconSolid,
  UserGroupIcon as UserGroupIconSolid,
  UserPlusIcon as UserPlusIconSolid,
  WalletIcon as WalletIconSolid
} from "@heroicons/react/24/solid";
import type { ComponentType, SVGProps } from "react";
import { MESSAGES_ENABLED } from "@/data/features";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { NavRailIconKey } from "./navRailIconOptics";

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;

type NavRailGroup = "primary" | "account" | "library";

export interface NavRailLinkConfig {
  group: NavRailGroup;
  iconKey: NavRailIconKey;
  outline: NavIcon;
  path: string;
  solid: NavIcon;
  titleKey: TranslationKey;
}

export const NAV_RAIL_LINKS: NavRailLinkConfig[] = [
  {
    group: "primary",
    iconKey: "home",
    outline: HomeIcon,
    path: "/",
    solid: HomeIconSolid,
    titleKey: "navbar.home"
  },
  {
    group: "primary",
    iconKey: "search",
    outline: MagnifyingGlassIcon,
    path: "/search",
    solid: MagnifyingGlassIconSolid,
    titleKey: "navbar.search"
  },
  {
    group: "primary",
    iconKey: "notifications",
    outline: BellIcon,
    path: "/notifications",
    solid: BellIconSolid,
    titleKey: "navbar.notifications"
  },
  // Hidden until launch (`MESSAGES_ENABLED`); the bottom bar and drawer
  // read this list, so leaving it out hides Messages everywhere.
  ...(MESSAGES_ENABLED
    ? [
        {
          // Listed after Notifications on the rail; the mobile drawer still
          // files it under its library section, since the tab bar has no
          // Messages tab.
          group: "library" as const,
          iconKey: "messages" as const,
          outline: ChatBubbleLeftRightIcon,
          path: "/messages",
          solid: ChatBubbleLeftRightIconSolid,
          titleKey: "messages.title" as const
        }
      ]
    : []),
  {
    group: "account",
    iconKey: "wallet",
    outline: WalletIcon,
    path: "/wallet",
    solid: WalletIconSolid,
    titleKey: "navbar.wallet"
  },
  {
    group: "account",
    iconKey: "bridge",
    outline: ArrowsRightLeftIcon,
    path: "/bridge",
    solid: ArrowsRightLeftIconSolid,
    titleKey: "navbar.bridge"
  },
  {
    group: "account",
    iconKey: "stock",
    outline: ArrowTrendingUpIcon,
    path: "/stock",
    solid: ArrowTrendingUpIconSolid,
    titleKey: "navbar.stock"
  },
  {
    group: "account",
    iconKey: "premium",
    outline: CheckBadgeIcon,
    path: "/premium",
    solid: CheckBadgeIconSolid,
    titleKey: "navbar.premium"
  },
  {
    group: "account",
    iconKey: "leaderboard",
    outline: TrophyIcon,
    path: "/leaderboard",
    solid: TrophyIconSolid,
    titleKey: "navbar.leaderboard"
  },
  {
    group: "account",
    iconKey: "connect",
    outline: UserPlusIcon,
    path: "/connect",
    solid: UserPlusIconSolid,
    titleKey: "navbar.connect"
  },
  {
    group: "library",
    iconKey: "groups",
    outline: UserGroupIcon,
    path: "/community",
    solid: UserGroupIconSolid,
    titleKey: "navbar.groups"
  },
  {
    group: "library",
    iconKey: "bookmarks",
    outline: BookmarkIcon,
    path: "/bookmarks",
    solid: BookmarkIconSolid,
    titleKey: "navbar.bookmarks"
  }
];

export const NAV_SETTINGS_ICON = {
  iconKey: "settings" as const,
  outline: Cog6ToothIcon,
  solid: Cog6ToothIconSolid
} satisfies {
  iconKey: NavRailIconKey;
  outline: NavIcon;
  solid: NavIcon;
};

const navRailLinkByPath = new Map(
  NAV_RAIL_LINKS.map((item) => [item.path, item] as const)
);

export const getNavRailLinkByPath = (
  path: string
): NavRailLinkConfig | undefined => navRailLinkByPath.get(path);
