import {
  CheckIcon,
  ChevronRightIcon,
  ClipboardDocumentIcon,
  LinkIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { memo, useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { TextBar } from "@/components/Shared/Shimmer/TextBars";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { Caption } from "@/components/Shared/UI/Typography";
import { canUseReferralProgram } from "@/helpers/canUseReferralProgram";
import cn from "@/helpers/cn";
import { SIDEBAR_CARD_TITLE_CLASS } from "@/helpers/designSystem";
import formatAddress from "@/helpers/formatAddress";
import { formatCompactNumber } from "@/helpers/formatCompactNumber";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import {
  type AuthorPayoutTotalsRankedRow,
  parseLeaderboardTotalHp
} from "@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard";
import {
  SURFACE_CARD_CLASS,
  SURFACE_INSET_CLASS,
  SURFACE_WELL_CLASS
} from "@/helpers/surfaceLayers";
import usePremiumTier from "@/hooks/usePremiumTier";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import type { AuthorPayoutLeaderboardPageContent } from "@/i18n/locales/pages/authorPayoutLeaderboard";
import type { AccountFragment } from "@/indexer/generated";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const YourRankCardShell = ({
  children,
  compact,
  isRanked
}: {
  children: ReactNode;
  compact: boolean;
  isRanked: boolean;
}) => (
  <div
    className={cn(
      "overflow-hidden",
      compact
        ? SURFACE_CARD_CLASS
        : cn(
            "rounded-control",
            SURFACE_INSET_CLASS,
            isRanked && "ring-1 ring-brand-500/20 dark:ring-brand-400/20"
          )
    )}
  >
    {children}
  </div>
);

/** The label's own line over a box as tall as the link with its button. */
const ReferralShimmer = () => (
  <div className="space-y-1.5">
    <TextBar barClassName="w-24" className="text-xs" />
    <Skeleton className="h-11 w-full rounded-control" />
  </div>
);

const LeaderboardReferralShare = ({
  account,
  compact = false,
  content
}: {
  account: AccountFragment;
  compact?: boolean;
  content: AuthorPayoutLeaderboardPageContent;
}) => {
  const { expiry, isLoading, tier } = usePremiumTier(account.address);
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const [copied, setCopied] = useState(false);

  const referralLink = useMemo(() => {
    const localName = account.username?.localName?.trim().toLowerCase();

    if (!localName || typeof window === "undefined") {
      return "";
    }

    return `${window.location.origin}/?ref=${encodeURIComponent(localName)}`;
  }, [account.username?.localName]);

  const canRefer = canUseReferralProgram(tier, expiry, isLoading);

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

  const handleOpenPremium = () => {
    hapticSelection();

    if (!currentAccount) {
      setShowAuthModal(true, "login");
    }
  };

  const upgradeClassName =
    "min-h-11 w-full rounded-control border border-brand-500/20 border-dashed bg-brand-500/[0.04] px-3 py-3 text-left transition-colors hover:border-brand-500/40 hover:bg-brand-500/[0.08] dark:bg-brand-500/10 dark:hover:bg-brand-500/15";
  const upgradeCopy = (
    <Caption className="leading-relaxed">
      {content.referralUpgradeBeforeLink}
      <span className="font-semibold text-brand-text">
        {content.referralUpgradeLinkLabel}
      </span>
      {content.referralUpgradeAfterLink}
    </Caption>
  );

  return (
    <div
      className={cn(
        "border-border-default border-t",
        compact ? "px-4 py-3" : "px-4 py-3.5 sm:px-5"
      )}
    >
      {isLoading ? (
        <ReferralShimmer />
      ) : canRefer ? (
        <div className="space-y-1.5">
          <Caption>{content.referralLinkLabel}</Caption>
          {compact ? (
            <div
              className={cn(
                SURFACE_WELL_CLASS,
                "flex items-center gap-1.5 p-1 pl-2.5"
              )}
            >
              <LinkIcon
                aria-hidden
                className="size-icon-xs shrink-0 text-brand-text"
              />
              <p
                className="min-w-0 flex-1 truncate font-medium text-text-primary text-xs"
                title={referralLink}
              >
                {`?ref=${account.username?.localName?.trim().toLowerCase() ?? ""}`}
              </p>
              <Button
                aria-label={content.referralCopyLink}
                className={cn(
                  "min-h-9 shrink-0 gap-1 rounded-well bg-surface-raised px-2.5 text-xs sm:min-h-9",
                  copied && "border-success-500/40 text-success-text"
                )}
                disabled={!referralLink}
                onClick={handleCopyLink}
                outline={!copied}
                size="sm"
                type="button"
              >
                {copied ? (
                  <CheckIcon aria-hidden className="size-icon-xs" />
                ) : (
                  <ClipboardDocumentIcon aria-hidden className="size-icon-xs" />
                )}
                {copied ? content.referralCopiedLink : content.referralCopyLink}
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                SURFACE_WELL_CLASS,
                "flex flex-col items-stretch gap-1.5 p-1.5 sm:flex-row sm:gap-2 sm:p-1"
              )}
            >
              <div className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-2 sm:min-h-11 sm:px-2.5">
                <LinkIcon
                  aria-hidden
                  className="size-icon-sm shrink-0 text-brand-text"
                />
                <p className="min-w-0 truncate text-text-primary text-xs">
                  {referralLink}
                </p>
              </div>
              <Button
                aria-label={content.referralCopyLink}
                className={cn(
                  "min-h-10 w-full shrink-0 justify-center gap-1.5 rounded-control bg-surface-raised px-3 text-xs sm:min-h-0 sm:w-auto",
                  copied && "border-success-500/40 text-success-text"
                )}
                disabled={!referralLink}
                onClick={handleCopyLink}
                outline={!copied}
                size="sm"
                type="button"
              >
                {copied ? (
                  <CheckIcon aria-hidden className="size-icon-xs" />
                ) : (
                  <ClipboardDocumentIcon aria-hidden className="size-icon-xs" />
                )}
                {copied ? content.referralCopiedLink : content.referralCopyLink}
              </Button>
            </div>
          )}
        </div>
      ) : currentAccount ? (
        <Link
          aria-label={content.referralUpgradeLinkLabel}
          className={upgradeClassName}
          onClick={() => {
            hapticSelection();
          }}
          to="/premium"
        >
          {upgradeCopy}
        </Link>
      ) : (
        <button
          aria-label={content.referralUpgradeLinkLabel}
          className={upgradeClassName}
          onClick={handleOpenPremium}
          type="button"
        >
          {upgradeCopy}
        </button>
      )}
    </div>
  );
};

interface YourRankCardProps {
  account: AccountFragment | null;
  compact?: boolean;
  content: AuthorPayoutLeaderboardPageContent;
  currentAccount: AccountFragment;
  /** Last row inside the card (the sidebar adds the monthly rewards). */
  footer?: ReactNode;
  isLoading: boolean;
  row: AuthorPayoutTotalsRankedRow | null;
}

const YourRankCard = ({
  account,
  compact = false,
  content,
  currentAccount,
  footer = null,
  isLoading,
  row
}: YourRankCardProps) => {
  if (isLoading) {
    return (
      <YourRankCardShell compact={compact} isRanked={false}>
        <div
          aria-busy="true"
          className={compact ? "px-4 py-3" : "px-4 py-4 sm:px-5"}
        >
          <TextBar barClassName="w-32" className={SIDEBAR_CARD_TITLE_CLASS} />
          <div
            className={cn(
              "mt-3 flex items-center",
              compact ? "gap-2" : "gap-3"
            )}
          >
            {/* The live avatar sits in a 44px link target. */}
            <span className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
              <Skeleton
                className={cn(
                  "shrink-0 rounded-avatar",
                  compact ? "size-10" : "size-12"
                )}
              />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
            <Skeleton className="h-7 w-16 shrink-0 rounded-full" />
          </div>
        </div>
        <div
          className={cn(
            "border-border-default border-t",
            compact ? "px-4 py-3" : "px-4 py-3.5 sm:px-5"
          )}
        >
          <ReferralShimmer />
        </div>
        {footer}
      </YourRankCardShell>
    );
  }

  if (!row) {
    return (
      <YourRankCardShell compact={compact} isRanked={false}>
        <div className={compact ? "px-4 py-3" : "px-4 py-4 sm:px-5"}>
          <h2 className={SIDEBAR_CARD_TITLE_CLASS}>{content.yourRankTitle}</h2>
          <p
            className={cn(
              "mt-1 text-text-secondary",
              compact ? "text-xs" : "text-sm"
            )}
          >
            {content.yourRankEmpty}
          </p>
        </div>
        {compact ? null : (
          <LeaderboardReferralShare
            account={currentAccount}
            compact={compact}
            content={content}
          />
        )}
        {footer}
      </YourRankCardShell>
    );
  }

  const totalHp = parseLeaderboardTotalHp(row);
  const profileAccount = account;
  const profileLink = profileAccount
    ? getAccount(profileAccount).link
    : `/account/${row.payout_author_address}`;
  const profileName = profileAccount
    ? getAccount(profileAccount).name
    : formatAddress(row.payout_author_address);
  const profileUsername = profileAccount
    ? getAccount(profileAccount).username
    : null;
  const avatarSize = compact ? 40 : 48;

  return (
    <YourRankCardShell compact={compact} isRanked>
      <div className={compact ? "px-4 py-3" : "px-4 py-4 sm:px-5"}>
        {compact ? (
          <Link
            // The title row is 18px tall; the ::before pad makes the whole
            // header a 44px target without pushing the card body down.
            className="group relative flex items-center justify-between gap-2 outline-none before:absolute before:inset-x-0 before:-inset-y-3.5 before:content-['']"
            onClick={() => {
              hapticSelection();
            }}
            to="/leaderboard"
          >
            <h2
              className={cn(
                SIDEBAR_CARD_TITLE_CLASS,
                "transition-colors group-hover:text-brand-text"
              )}
            >
              {content.yourRankTitle}{" "}
              <span className="font-semibold tabular-nums">
                #{formatCompactNumber(row.rank)}
              </span>
            </h2>
            <ChevronRightIcon
              aria-hidden
              className="size-icon-xs shrink-0 text-text-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-text"
            />
          </Link>
        ) : (
          <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
            {content.yourRankTitle}{" "}
            <span className="font-semibold tabular-nums">
              #{formatCompactNumber(row.rank)}
            </span>
          </h2>
        )}
        <div
          className={cn("mt-3 flex items-center", compact ? "gap-2" : "gap-3")}
        >
          <Link
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center outline-none"
            onClick={() => {
              hapticSelection();
            }}
            to={profileLink}
          >
            {profileAccount ? (
              <AvatarImage
                alt=""
                className={cn(
                  "rounded-avatar object-cover",
                  compact ? "size-10" : "size-12"
                )}
                height={avatarSize}
                loading="lazy"
                src={getAvatar(profileAccount)}
                width={avatarSize}
              />
            ) : (
              <span
                className={cn(
                  "flex items-center justify-center rounded-full bg-surface-hover text-text-secondary text-xs",
                  compact ? "size-10" : "size-12"
                )}
              >
                {formatAddress(row.payout_author_address).slice(0, 4)}
              </span>
            )}
          </Link>
          <div className="min-w-0 flex-1">
            {profileAccount ? (
              <>
                <AccountNameWithPremiumBadge
                  address={profileAccount.address}
                  className="text-sm text-text-primary"
                  name={profileName}
                />
                <Caption className="truncate">
                  {profileUsername?.startsWith("#")
                    ? profileUsername
                    : `@${profileUsername ?? ""}`}
                </Caption>
              </>
            ) : (
              <Link className="text-sm text-text-primary" to={profileLink}>
                {profileName}
              </Link>
            )}
          </div>
          <div className="shrink-0 rounded-full bg-brand-500/10 px-2.5 py-1 text-right sm:px-3 sm:py-1.5">
            <p className="font-semibold text-brand-text text-xs tabular-nums sm:text-sm">
              {formatCompactNumber(totalHp)} {content.pointsUnit}
            </p>
          </div>
        </div>
      </div>
      <LeaderboardReferralShare
        account={currentAccount}
        compact={compact}
        content={content}
      />
      {footer}
    </YourRankCardShell>
  );
};

export default memo(YourRankCard);
