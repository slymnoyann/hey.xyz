import {
  ChartBarIcon,
  Cog6ToothIcon,
  UserGroupIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { useEffect } from "react";
import GuestJoinCard from "@/components/Shared/Guest/GuestJoinCard";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { pageGuestInviteStore } from "@/store/non-persisted/guest/usePageGuestInviteStore";
import PageLayout from "./PageLayout";

type NotLoggedInVariant = "analytics" | "groups" | "settings";

/**
 * Copy for gated sub-pages that share a section's wall (every settings tab,
 * every group settings tab). A bare wall used to read "You're not logged in"
 * over the generic "like, reply and earn" line, which says nothing about the
 * page the visitor opened.
 */
const VARIANTS: Record<
  NotLoggedInVariant,
  {
    icon: ReactNode;
    pageTitleKey: TranslationKey;
    pointsKey: TranslationKey;
    titleKey: TranslationKey;
  }
> = {
  analytics: {
    icon: <ChartBarIcon aria-hidden className="size-icon-xl" />,
    pageTitleKey: "settings.analytics",
    pointsKey: "guest.walls.analytics.points",
    titleKey: "guest.walls.analytics.title"
  },
  groups: {
    icon: <UserGroupIcon aria-hidden className="size-icon-xl" />,
    pageTitleKey: "group.menu.settings",
    pointsKey: "guest.walls.groups.points",
    titleKey: "guest.walls.groups.title"
  },
  settings: {
    icon: <Cog6ToothIcon aria-hidden className="size-icon-xl" />,
    pageTitleKey: "settings.title",
    pointsKey: "guest.walls.settings.points",
    titleKey: "guest.walls.settings.title"
  }
};

interface NotLoggedInProps {
  variant?: NotLoggedInVariant;
  /**
   * Optional page-specific line naming what the page offers. Falls back to the
   * generic invitation so a page without its own copy still reads as one card
   * instead of a bare sentence on a grey page.
   */
  messageKey?: TranslationKey;
  pageTitleKey?: TranslationKey;
  pointsKey?: TranslationKey;
  icon?: ReactNode;
  titleKey?: TranslationKey;
}

/**
 * The one sign-in wall used by every gated page.
 *
 * Previously each page printed its own sentence in the middle of the page with
 * no card and no reason to join; the shared card gives the same structure
 * everywhere: icon, what the page is, what joining unlocks, and the two ways in.
 *
 * The card fills the feed column: at a fixed narrower width it sat in the
 * middle of the column like a dialog someone forgot to close, while every
 * other card on the site runs edge to edge.
 */
const NotLoggedIn = ({ messageKey, variant, ...props }: NotLoggedInProps) => {
  const { t } = useLocale();
  const preset = variant ? VARIANTS[variant] : null;
  const icon = props.icon ?? preset?.icon;
  const pointsKey = props.pointsKey ?? preset?.pointsKey;
  // The browser tab names the page the visitor opened, not "Not logged in".
  const pageTitleKey =
    props.pageTitleKey ??
    preset?.pageTitleKey ??
    "shared.notLoggedIn.pageTitle";
  const titleKey =
    props.titleKey ?? preset?.titleKey ?? "shared.notLoggedIn.title";

  // The wall owns this screen's invitation, so the rail card and the bottom
  // bar step back while it is mounted.
  useEffect(() => {
    pageGuestInviteStore.getState().claimInvite();

    return () => {
      pageGuestInviteStore.getState().releaseInvite();
    };
  }, []);

  return (
    <PageLayout noIndex title={t(pageTitleKey)}>
      <div className="p-4 md:p-5">
        <GuestJoinCard
          className="w-full"
          description={
            messageKey ? t(messageKey) : pointsKey ? t(pointsKey) : undefined
          }
          // The page's own line is the description. The generic "like, reply
          // and earn" fallback read as filler under a page title like
          // "Join Hey to see your messages", so it only shows on a wall that
          // has no copy of its own.
          icon={icon}
          points={messageKey && pointsKey ? t(pointsKey) : undefined}
          surface="page_wall"
          title={t(titleKey)}
          titleAs="h1"
        />
      </div>
    </PageLayout>
  );
};

export default NotLoggedIn;
