import {
  CheckIcon,
  ChevronRightIcon,
  ClipboardDocumentIcon,
  LinkIcon
} from "@heroicons/react/24/outline";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { Caption, Text } from "@/components/Shared/UI/Typography";
import { canUseReferralProgram } from "@/helpers/canUseReferralProgram";
import cn from "@/helpers/cn";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import { getAuthorPayoutLeaderboardPage } from "@/i18n/locales/pages/authorPayoutLeaderboard";
import { getReferralSettingsPage } from "@/i18n/locales/pages/settings/referral";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const ReferralSettings = () => {
  const { currentAccount } = useAccountStore();
  const { locale } = useLocale();
  const content = getReferralSettingsPage(locale);
  const { expiry, isLoading, tier } = usePremiumTier(currentAccount?.address);
  const [copied, setCopied] = useState(false);

  const referralLink = useMemo(() => {
    const localName = currentAccount?.username?.localName?.trim().toLowerCase();

    if (!localName || typeof window === "undefined") {
      return "";
    }

    return `${window.location.origin}/?ref=${encodeURIComponent(localName)}`;
  }, [currentAccount?.username?.localName]);

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  const canRefer = canUseReferralProgram(tier, expiry, isLoading);

  if (!canRefer) {
    return (
      <PageLayout title={content.pageTitle} {...settingsPageLayoutProps}>
        <Card>
          <CardHeader
            icon={<BackButton path="/settings" />}
            title={content.title}
            titleAs="h1"
            titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
          />
          <p className="linkify p-4 text-sm text-text-secondary leading-relaxed sm:p-5">
            {content.upgradePrompt.beforeLink}
            <Link to="/premium">{content.upgradePrompt.linkLabel}</Link>
            {content.upgradePrompt.afterLink}
          </p>
        </Card>
      </PageLayout>
    );
  }

  const handleCopyLink = async () => {
    if (!referralLink) {
      return;
    }

    hapticSelection();

    try {
      await navigator.clipboard.writeText(referralLink);
      hapticSuccess();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(getStoredTranslator()("common.copyFailed"));
    }
  };

  const leaderboardCopy = getAuthorPayoutLeaderboardPage(locale);

  return (
    <PageLayout title={content.pageTitle} {...settingsPageLayoutProps}>
      <Card>
        <CardHeader
          icon={<BackButton path="/settings" />}
          title={content.title}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        <div className="space-y-4 p-4 sm:p-5">
          <p className="text-sm text-text-secondary leading-relaxed">
            {content.description}
          </p>
          <div className="space-y-2">
            <Text className="font-medium">{content.linkLabel}</Text>
            <div
              className={cn(
                SURFACE_WELL_CLASS,
                "flex min-h-12 flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap"
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <LinkIcon
                  aria-hidden
                  className="size-icon-sm shrink-0 text-brand-text"
                />
                <span className="min-w-0 truncate text-text-primary text-xs">
                  {referralLink}
                </span>
              </div>
              <button
                aria-label={content.copyLink}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-raised px-3.5 py-1.5 font-semibold text-text-primary text-xs shadow-card transition-colors duration-150 ease-standard hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 dark:bg-fill-control dark:shadow-none",
                  FOCUS_RING_CLASS
                )}
                disabled={!referralLink}
                onClick={handleCopyLink}
                type="button"
              >
                {copied ? (
                  <CheckIcon
                    aria-hidden
                    className="size-icon-xs text-success-text"
                  />
                ) : (
                  <ClipboardDocumentIcon aria-hidden className="size-icon-xs" />
                )}
                <span>{copied ? content.copiedLink : content.copyLink}</span>
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Caption>{content.rewardNote}</Caption>
            <Link
              className={cn(
                "inline-flex items-center gap-0.5 font-semibold text-brand-text text-xs hover:underline",
                FOCUS_RING_CLASS
              )}
              onClick={() => hapticSelection()}
              to="/leaderboard"
            >
              <span>{leaderboardCopy.topLink}</span>
              <ChevronRightIcon aria-hidden className="size-icon-xs shrink-0" />
            </Link>
          </div>
        </div>
      </Card>
    </PageLayout>
  );
};

export default ReferralSettings;
