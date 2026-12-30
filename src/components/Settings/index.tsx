import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import BackButton from "@/components/Shared/BackButton";
import AnimatedIcon, {
  useNavIconPlayback
} from "@/components/Shared/Navbar/AnimatedIcon";
import Logout from "@/components/Shared/Navbar/NavItems/Logout";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import AppearanceControl from "@/components/Shared/UI/AppearanceControl";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import GroupedListRow from "@/components/Shared/UI/GroupedListRow";
import { canUseReferralProgram } from "@/helpers/canUseReferralProgram";
import cn from "@/helpers/cn";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { AccountFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import SettingsMotionGlyph from "./SettingsMotionGlyph";
import type { SettingsIconKey } from "./settingsIconMotions";

interface SettingsLink {
  iconKey: SettingsIconKey;
  titleKey: TranslationKey;
  url: string;
}

const SETTINGS_ICON_CLASS = "size-icon-lg shrink-0 text-text-secondary";

/**
 * On a phone the cards run from edge to edge, like every page below this one:
 * a rounded corner against the side of the screen reads as a cut-off card.
 */
const SETTINGS_CARD_CLASS =
  "overflow-hidden max-md:rounded-[0px] max-md:border-x-0";

const SettingsSection = ({
  children,
  title
}: {
  children: ReactNode;
  title?: string;
}) => (
  <section className="space-y-2">
    {title ? (
      <h2 className="px-5 font-semibold text-text-secondary text-xs">
        {title}
      </h2>
    ) : null}
    <Card
      className={cn("divide-y divide-border-default", SETTINGS_CARD_CLASS)}
      variant="panel"
    >
      {children}
    </Card>
  </section>
);

const SettingsRowLink = ({
  iconKey,
  title,
  url
}: {
  iconKey: SettingsIconKey;
  title: string;
  url: string;
}) => {
  const { iconRef, playFromFocus, playFromPointer } = useNavIconPlayback(false);

  return (
    <GroupedListRow
      href={url}
      onFocus={playFromFocus}
      onPointerEnter={playFromPointer}
    >
      <span className="flex min-w-0 items-center gap-3">
        <AnimatedIcon name={iconKey} ref={iconRef}>
          <SettingsMotionGlyph
            className={SETTINGS_ICON_CLASS}
            iconKey={iconKey}
          />
        </AnimatedIcon>
        <span className="text-text-primary">{title}</span>
      </span>
    </GroupedListRow>
  );
};

const AccountSettings = () => {
  const { currentAccount } = useAccountStore();
  const { t } = useLocale();
  const {
    expiry,
    isLoading: isPremiumLoading,
    tier
  } = usePremiumTier(currentAccount?.address);

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<Cog6ToothIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="navbar.settings"
        pointsKey="guest.walls.settings.points"
        titleKey="guest.walls.settings.title"
      />
    );
  }

  const canRefer = canUseReferralProgram(tier, expiry, isPremiumLoading);

  const accountPages: SettingsLink[] = [
    {
      iconKey: "personalize",
      titleKey: "settings.personalize",
      url: "/settings/personalize"
    },
    {
      iconKey: "monetize",
      titleKey: "settings.monetize",
      url: "/settings/monetize"
    },
    {
      iconKey: "username",
      titleKey: "settings.username",
      url: "/settings/username"
    },
    {
      iconKey: "manager",
      titleKey: "settings.manager",
      url: "/settings/manager"
    },
    {
      iconKey: "sessions",
      titleKey: "settings.sessions",
      url: "/settings/sessions"
    },
    {
      iconKey: "language",
      titleKey: "settings.language",
      url: "/settings/language"
    },
    {
      // Premium-gated on the page itself, so non-members can still discover it
      // and land on the upgrade prompt instead of a dead feature.
      iconKey: "analytics",
      titleKey: "settings.analytics",
      url: "/analytics"
    }
  ];

  if (canRefer) {
    accountPages.push({
      iconKey: "referral",
      titleKey: "settings.referral",
      url: "/settings/referral"
    });
  }

  return (
    <PageLayout title={t("settings.title")} {...settingsPageLayoutProps}>
      <Card
        className={cn(SETTINGS_CARD_CLASS, "max-md:border-t-0")}
        variant="panel"
      >
        <CardHeader
          icon={<BackButton path="/" />}
          title={t("settings.title")}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        <div className="p-5">
          <SingleAccount
            account={currentAccount as AccountFragment}
            isBig
            showUserPreview={false}
          />
        </div>
      </Card>
      <div className="mt-5 space-y-6 px-0 md:px-0">
        <SettingsSection title={t("settings.sectionAccount")}>
          {accountPages.map((page) => (
            <SettingsRowLink
              iconKey={page.iconKey}
              key={page.url}
              title={t(page.titleKey)}
              url={page.url}
            />
          ))}
        </SettingsSection>
        <SettingsSection title={t("settings.sectionPrivacy")}>
          <SettingsRowLink
            iconKey="blocked"
            title={t("settings.blockedAccounts")}
            url="/settings/blocked"
          />
          <SettingsRowLink
            iconKey="muted"
            title={t("settings.mutedWords.title")}
            url="/settings/muted-words"
          />
        </SettingsSection>
        <SettingsSection title={t("settings.sectionNotifications")}>
          <SettingsRowLink
            iconKey="alert"
            title={t("settings.notifications")}
            url="/settings/notifications"
          />
        </SettingsSection>
        <SettingsSection title={t("settings.appearance")}>
          <AppearanceControl withIcons />
        </SettingsSection>
        <SettingsSection title={t("settings.sectionDeveloper")}>
          <SettingsRowLink
            iconKey="developer"
            title={t("settings.developer")}
            url="/settings/developer"
          />
        </SettingsSection>
        <SettingsSection>
          <Logout
            className={cn(
              "flex min-h-9 w-full items-center gap-3 px-5 py-0 text-base sm:min-h-11",
              "text-danger-text transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
            )}
          />
        </SettingsSection>
      </div>
    </PageLayout>
  );
};

export default AccountSettings;
