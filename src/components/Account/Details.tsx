import {
  CalendarIcon,
  EllipsisHorizontalIcon,
  LinkIcon,
  MapPinIcon
} from "@heroicons/react/24/outline";
import { lazy, memo, Suspense, useCallback, useState } from "react";
import { useNavigate } from "react-router";
import AccountBioTranslatedMarkup from "@/components/Account/AccountBioTranslatedMarkup";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import Button from "@/components/Shared/UI/Button";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import { MESSAGES_ENABLED } from "@/data/features";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import getAccountAttribute from "@/helpers/getAccountAttribute";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { markdownToReadableText } from "@/helpers/markdownToPlainText";
import { accountViewTransitionName } from "@/helpers/navigation/accountFeedViewTransition";
import { normalizeProfileExternalLink } from "@/helpers/normalizeProfileExternalLink";
import {
  profileActionMenuClassName,
  profileActionPillClassName
} from "@/helpers/profileActionStyles";
import { createMenuLoader, useLazyMenu } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Followerings from "./Followerings";
import FollowersYouKnowOverview from "./FollowersYouKnowOverview";
import FounderCommunities from "./FounderCommunities";
import type { AccountMenuProps } from "./Menu";
import MessageButton from "./MessageButton";
import MetaDetails from "./MetaDetails";
import OtherLensAccounts from "./OtherLensAccounts";
import ProfileAuthorSocialPaymentTotal from "./ProfileAuthorSocialPaymentTotal";
import ProfilePremiumUpgradeCue from "./ProfilePremiumUpgradeCue";
import {
  PROFILE_AVATAR_OVERLAP_CLASS,
  PROFILE_DETAILS_CLASS
} from "./profileLayout";

const FollowUnfollowButton = lazy(() =>
  firstScreenModule("FollowUnfollowButton", () =>
    optionalImport(
      () => import("@/components/Shared/Account/FollowUnfollowButton")
    )
  )
);
const accountMenuLoader = createMenuLoader<AccountMenuProps>(
  () => import("./Menu")
);
const AvatarLightBox = lazy(() =>
  optionalImport(() => import("@/components/Shared/UI/AvatarLightBox"))
);

interface DetailsProps {
  isBlockedByMe: boolean;
  hasBlockedMe: boolean;
  account: AccountFragment;
  canRenderTranslatedBio?: boolean;
  /** Cover has settled; start non-critical header requests. */
  enableProfileChrome?: boolean;
  graphFollowStats?: {
    followers: number;
    following: number;
  } | null;
  /** Public SSR shell is showing; keep follow as a placeholder until AccountQuery. */
  isAccountPending?: boolean;
}

const profileActionButtonClassName = `${profileActionPillClassName} min-w-20`;

const FollowButtonFallback = () => (
  <Skeleton
    className={`${profileActionButtonClassName} min-w-20 border border-border-default sm:min-w-24`}
  />
);

/**
 * One meta line's worth of space while the account resolves.
 *
 * Measured context: reserving the bio as well made `/u/:username` worse on the
 * built bundle (CLS 0.000 -> 0.022), because a profile whose bio is shorter than
 * the reservation collapses by the difference when the account lands — the shift
 * is moved, not removed. The meta row does not have that problem: it is one line
 * either way, so the placeholder is replaced by something the same height.
 *
 * The placeholder reuses `MetaDetails` itself so a change to its padding, icon
 * size, or font cannot desync the reservation from what replaces it.
 */
const ProfileMetaReserve = () => (
  <div aria-hidden className="invisible">
    <MetaDetails icon={null}>{"\u00A0"}</MetaDetails>
  </div>
);

/** The plain button until the first tap; that same tap opens the real menu. */
const DeferredAccountMenu = (props: AccountMenuProps) => {
  const { t } = useLocale();
  const { buttonProps, Menu, open } = useLazyMenu(accountMenuLoader);

  if (Menu) {
    return <Menu {...props} autoOpen />;
  }

  return (
    <button
      {...buttonProps}
      aria-label={t("account.menu.more")}
      className={profileActionMenuClassName}
      onClick={open}
      type="button"
    >
      <EllipsisHorizontalIcon className="size-icon-lg text-text-secondary" />
    </button>
  );
};

const Details = ({
  isBlockedByMe = false,
  hasBlockedMe = false,
  account,
  canRenderTranslatedBio = true,
  enableProfileChrome = true,
  graphFollowStats,
  isAccountPending = false
}: DetailsProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const viewTransitionAccountId = useAccountLinkStore().viewTransitionAccountId;
  const [showLightBox, setShowLightBox] = useState<boolean>(false);
  const accountAvatarTransitionName =
    viewTransitionAccountId === account.address.toLowerCase()
      ? accountViewTransitionName(account.address)
      : undefined;

  const handleShowLightBox = useCallback(() => {
    hapticSelection();
    setShowLightBox(true);
  }, []);

  const handleCloseLightBox = useCallback(() => {
    setShowLightBox(false);
  }, []);

  const handleEditAccount = useCallback(() => {
    hapticSelection();
    navigate("/settings/personalize");
  }, [navigate]);

  const showProfileMeta = !isBlockedByMe && !hasBlockedMe;
  const locationRaw = showProfileMeta
    ? getAccountAttribute("location", account?.metadata?.attributes)
    : null;
  const locationUrl =
    locationRaw && /^https?:\/\//i.test(locationRaw.trim())
      ? normalizeProfileExternalLink("website", locationRaw.trim())
      : null;
  const location = locationUrl ? null : locationRaw;
  const externalLink = (attribute: "website" | "x") => {
    const value = showProfileMeta
      ? getAccountAttribute(attribute, account?.metadata?.attributes)
      : null;

    return value ? normalizeProfileExternalLink(attribute, value) : null;
  };
  const website = externalLink("website");
  const x = externalLink("x");
  const joinedLabel =
    showProfileMeta && account.createdAt
      ? t("account.joined").replace(
          "{date}",
          formatLocalizedDateTime(account.createdAt, "accountJoined")
        )
      : null;
  return (
    <div className={PROFILE_DETAILS_CLASS}>
      <div className="flex items-end justify-between gap-2 sm:gap-3">
        <div className={PROFILE_AVATAR_OVERLAP_CLASS}>
          <button
            aria-label={getAccount(account).name}
            className="relative block size-full overflow-hidden rounded-avatar outline-none ring-4 ring-surface-raised transition-transform duration-200 ease-standard after:pointer-events-none after:absolute after:inset-0 after:rounded-avatar after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] hover:scale-[1.02] focus-visible:bg-surface-hover active:scale-[0.98] motion-reduce:active:scale-100 motion-reduce:hover:scale-100 dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)]"
            onClick={handleShowLightBox}
            type="button"
          >
            <AvatarImage
              alt=""
              className="size-full cursor-pointer rounded-avatar bg-surface-inset object-cover"
              height={112}
              loading="eager"
              src={getAvatar(account, TRANSFORMS.PROFILE_AVATAR)}
              style={
                accountAvatarTransitionName
                  ? { viewTransitionName: accountAvatarTransitionName }
                  : undefined
              }
              width={112}
            />
          </button>
          <DialogPresence>
            {showLightBox ? (
              <Suspense fallback={null}>
                <AvatarLightBox
                  alt={getAccount(account).name} // alt-ok: image-only lightbox
                  onClose={handleCloseLightBox}
                  show={showLightBox}
                  src={getAvatar(account, TRANSFORMS.EXPANDED_AVATAR)}
                />
              </Suspense>
            ) : null}
          </DialogPresence>
        </div>
        <div className="mb-0.5 flex min-w-0 flex-1 flex-nowrap items-center justify-end gap-1 sm:gap-2">
          {showProfileMeta ? (
            <ProfileAuthorSocialPaymentTotal
              accountAddress={account.address}
              enabled={enableProfileChrome && !isAccountPending}
            />
          ) : null}
          {currentAccount?.address === account.address ? (
            <Button
              aria-label={t("account.editAccount")}
              className={profileActionButtonClassName}
              onClick={handleEditAccount}
              outline
            >
              {t("account.editAccount")}
            </Button>
          ) : isBlockedByMe || hasBlockedMe ? null : isAccountPending ? (
            <FollowButtonFallback />
          ) : (
            <Suspense fallback={<FollowButtonFallback />}>
              <FollowUnfollowButton
                account={account}
                buttonClassName={profileActionButtonClassName}
              />
            </Suspense>
          )}
          {showProfileMeta ? (
            <ProfilePremiumUpgradeCue
              account={account}
              enabled={enableProfileChrome && !isAccountPending}
            />
          ) : null}
          {MESSAGES_ENABLED &&
          currentAccount &&
          currentAccount.address !== account.address &&
          !isBlockedByMe &&
          !hasBlockedMe &&
          !isAccountPending ? (
            <MessageButton address={account.address} />
          ) : null}
          <DeferredAccountMenu account={account} showTip={showProfileMeta} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="space-y-0.5">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h1 className="min-w-0">
              <AccountNameWithPremiumBadge
                address={account.address}
                badgeSize="lg"
                className="font-bold text-lg leading-tight sm:text-2xl"
                enablePremium={enableProfileChrome}
                name={getAccount(account).name}
              />
            </h1>
          </div>
          {/* Room on the right for the bio's translate control. */}
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 pr-9">
            <Slug
              className="text-sm text-text-secondary leading-tight"
              prefix="@"
              slug={getAccount(account).username}
            />
            {account.operations?.isFollowingMe ? (
              <div className="w-fit shrink-0 rounded-full bg-surface-hover px-2 py-0.5 text-text-secondary text-xs">
                {t("account.followsYou")}
              </div>
            ) : null}
          </div>
        </div>
        {showProfileMeta && account?.metadata?.bio ? (
          canRenderTranslatedBio ? (
            <AccountBioTranslatedMarkup
              address={account.address}
              bio={account.metadata.bio}
              className="markup linkify"
              controlAbove
              immediate
            />
          ) : (
            <div className="markup linkify">
              <p className="whitespace-pre-wrap break-words">
                {markdownToReadableText(account.metadata.bio)}
              </p>
            </div>
          )
        ) : null}
        {showProfileMeta ? (
          // Line icons carry ~2px of air inside their box; pull the row out so it
          // starts where the bio does.
          <div className="-ml-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
            {location || locationUrl || joinedLabel ? (
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
                {location ? (
                  <MetaDetails icon={<MapPinIcon aria-hidden />}>
                    {location}
                  </MetaDetails>
                ) : locationUrl ? (
                  <MetaDetails
                    className="max-w-[15rem] sm:max-w-xs"
                    href={locationUrl.href}
                    icon={<LinkIcon aria-hidden />}
                    onClick={hapticSelection}
                  >
                    {locationUrl.label}
                  </MetaDetails>
                ) : null}
                {joinedLabel ? (
                  <MetaDetails
                    className="shrink-0"
                    icon={<CalendarIcon aria-hidden />}
                  >
                    {joinedLabel}
                  </MetaDetails>
                ) : null}
              </div>
            ) : isAccountPending && !website && !x ? (
              <ProfileMetaReserve />
            ) : null}
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
              {website ? (
                <MetaDetails
                  className="max-w-[15rem] sm:max-w-xs"
                  href={website.href}
                  icon={<LinkIcon aria-hidden />}
                  onClick={hapticSelection}
                >
                  {website.label}
                </MetaDetails>
              ) : null}
              {x ? (
                <MetaDetails
                  className="max-w-[15rem] sm:max-w-xs"
                  href={x.href}
                  icon={
                    // Drawn to its edges, unlike the line icons beside it.
                    <svg
                      aria-label={t("common.xLogoAlt")}
                      className="scale-[0.82]"
                      fill="currentColor"
                      role="img"
                      viewBox="0 0 24 24"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  }
                  onClick={hapticSelection}
                >
                  {x.label}
                </MetaDetails>
              ) : null}
              <span className="min-w-0">
                <OtherLensAccounts
                  account={account}
                  enabled={enableProfileChrome && !isAccountPending}
                />
              </span>
            </div>
          </div>
        ) : null}
        {showProfileMeta ? (
          <div className="space-y-1">
            <Followerings
              account={account}
              graphFollowStats={graphFollowStats}
            />
            {currentAccount?.address !== account.address ? (
              <FollowersYouKnowOverview
                address={account.address}
                username={getAccount(account).username}
              />
            ) : null}
          </div>
        ) : null}
      </div>
      {showProfileMeta ? (
        <FounderCommunities address={account.address} />
      ) : null}
    </div>
  );
};

export default memo(Details);
