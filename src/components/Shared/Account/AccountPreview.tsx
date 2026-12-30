import { useApolloClient } from "@apollo/client";
import * as HoverCard from "@radix-ui/react-hover-card";
import { lazy, Suspense, useEffect, useState } from "react";
import AccountLink from "@/components/Shared/Account/AccountLink";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Markup from "@/components/Shared/Markup";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import { AvatarImage } from "@/components/Shared/UI/Image";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import getMentions from "@/helpers/getMentions";
import { optionalImport } from "@/helpers/lazyWithRetry";
import nFormatter from "@/helpers/nFormatter";
import resolveAccountByLocalName from "@/helpers/resolveAccountByLocalName";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import truncateByWords from "@/helpers/truncateByWords";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFragment,
  type AccountStats,
  useAccountLazyQuery,
  useFullAccountLazyQuery
} from "@/indexer/generated";

const FollowUnfollowButton = lazy(() =>
  optionalImport(() => import("./FollowUnfollowButton"))
);

/** A mouse on its way to something else crosses many names. */
const OPEN_DELAY_MS = 500;
/** Long enough to reach the card across the gap under the name. */
const CLOSE_DELAY_MS = 250;

/** The card's own shape, so it does not grow when the account arrives. */
const PreviewSkeleton = () => (
  <div aria-busy="true" className="space-y-3 p-4">
    <div className="flex items-center justify-between">
      <Skeleton className="size-12 rounded-avatar" />
      <Skeleton className="h-8 w-20 rounded-full" />
    </div>
    <div className="space-y-2">
      <Skeleton className="h-4 w-32 rounded-control" />
      <Skeleton className="h-3.5 w-24 rounded-control" />
    </div>
    <Skeleton className="h-3.5 w-full rounded-control" />
    <Skeleton className="h-4 w-40 rounded-control" />
  </div>
);

const PreviewStat = ({ count, label }: { count: number; label: string }) => (
  <div className="flex items-baseline space-x-1">
    <div className="font-semibold text-sm text-text-primary tabular-nums">
      {nFormatter(count)}
    </div>
    <div className="text-sm text-text-secondary">{label}</div>
  </div>
);

const PreviewContent = ({
  account,
  onNavigate,
  stats
}: {
  account: AccountFragment;
  onNavigate: () => void;
  stats?: AccountStats;
}) => {
  const { t } = useLocale();
  const { name, username } = getAccount(account);
  const followers = sanitizeGraphFollowCount(
    stats?.graphFollowStats?.followers
  );

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <AccountLink
          account={account}
          aria-hidden
          className="relative block size-12 shrink-0 overflow-hidden rounded-avatar outline-none after:pointer-events-none after:absolute after:inset-0 after:rounded-avatar after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"
          onClick={onNavigate}
          tabIndex={-1}
        >
          <AvatarImage
            alt=""
            className="size-full rounded-avatar bg-surface-inset object-cover"
            height={48}
            loading="eager"
            src={getAvatar(account)}
            width={48}
          />
        </AccountLink>
        <Suspense
          fallback={<Skeleton className="h-8 w-20 shrink-0 rounded-full" />}
        >
          <FollowUnfollowButton account={account} small />
        </Suspense>
      </div>
      <AccountLink
        account={account}
        className="flex w-full flex-col items-start gap-y-1 outline-none"
        onClick={onNavigate}
      >
        <AccountNameWithPremiumBadge
          address={account.address}
          className="text-sm sm:text-base"
          name={name}
        />
        <Slug className="block text-sm" prefix="@" slug={username} />
        {account.operations?.isFollowingMe ? (
          <span className="w-fit rounded-full bg-surface-inset px-2 py-0.5 text-text-secondary text-xs">
            {t("account.followsYou")}
          </span>
        ) : null}
      </AccountLink>
      {account.metadata?.bio ? (
        <div className="linkify mt-2 break-words text-sm leading-snug">
          <Markup
            className="markup linkify break-words text-sm leading-snug"
            mentions={getMentions(account.metadata.bio)}
          >
            {truncateByWords(account.metadata.bio, 20)}
          </Markup>
        </div>
      ) : null}
      <div className="flex items-center space-x-3">
        <PreviewStat
          count={sanitizeGraphFollowCount(stats?.graphFollowStats?.following)}
          label={t("account.following")}
        />
        <PreviewStat
          count={followers}
          label={
            followers === 1 ? t("account.follower") : t("account.followers")
          }
        />
      </div>
    </div>
  );
};

interface AccountPreviewProps {
  address?: string;
  /** The mouse is on the name, or on this card. */
  isWanted: boolean;
  username?: string;
}

/** The card itself; `AccountHoverCard` mounts it on the first hover. */
const AccountPreview = ({
  address,
  isWanted,
  username
}: AccountPreviewProps) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const [loadFullAccount, { data }] = useFullAccountLazyQuery();
  const [loadAccountByUsername] = useAccountLazyQuery();
  const [hasResolved, setHasResolved] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const accountAddress = address?.trim() || undefined;
  const localUsername = username?.trim() || undefined;

  useEffect(() => {
    const timer = window.setTimeout(
      () => setIsOpen(isWanted),
      isWanted ? OPEN_DELAY_MS : CLOSE_DELAY_MS
    );

    return () => window.clearTimeout(timer);
  }, [isWanted]);

  useEffect(() => {
    let isGone = false;

    const resolveAddress = async (): Promise<string | undefined> => {
      if (accountAddress || !localUsername) {
        return accountAddress;
      }

      const { data: usernameData } = await loadAccountByUsername({
        variables: { request: { username: { localName: localUsername } } }
      });

      return (
        usernameData?.account?.address ??
        (await resolveAccountByLocalName(client, localUsername))?.address
      );
    };

    const load = async (): Promise<void> => {
      try {
        const resolvedAddress = await resolveAddress();

        if (resolvedAddress) {
          await loadFullAccount({
            variables: {
              accountRequest: { address: resolvedAddress },
              accountStatsRequest: { account: resolvedAddress }
            }
          });
        }
      } finally {
        if (!isGone) {
          setHasResolved(true);
        }
      }
    };

    void load().catch(() => {});

    return () => {
      isGone = true;
    };
  }, [
    accountAddress,
    client,
    loadAccountByUsername,
    loadFullAccount,
    localUsername
  ]);

  return (
    <HoverCard.Root onOpenChange={setIsOpen} open={isOpen}>
      <HoverCard.Trigger asChild>
        <span aria-hidden className="pointer-events-none absolute inset-0" />
      </HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          asChild
          className="z-menu-modal w-72 origin-(--radix-hover-card-content-transform-origin)"
          collisionPadding={12}
          side="bottom"
          sideOffset={6}
        >
          {/* A press here is not a press on the link the card belongs to. */}
          <div
            onClick={stopEventPropagation}
            onPointerDown={stopEventPropagation}
          >
            <div
              className={cn(
                "motion-dropdown overflow-hidden text-left",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
            >
              {data?.account ? (
                <PreviewContent
                  account={data.account as AccountFragment}
                  onNavigate={() => setIsOpen(false)}
                  stats={data.accountStats as AccountStats | undefined}
                />
              ) : hasResolved ? (
                <div className="flex h-12 items-center px-4 text-sm text-text-secondary">
                  {t("shared.accountPreview.notFound")}
                </div>
              ) : (
                <PreviewSkeleton />
              )}
            </div>
          </div>
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
};

export default AccountPreview;
