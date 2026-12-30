import { useEffect, useMemo } from "react";
import { useParams } from "react-router";
import BackButton from "@/components/Shared/BackButton";
import Cover, { resolveCoverSources } from "@/components/Shared/Cover";
import PageBreadcrumbs from "@/components/Shared/PageBreadcrumbs";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import { accountMatchesProfileRoute } from "@/helpers/accountMatchesProfileRoute";
import { buildPostShareTitle } from "@/helpers/buildPostDocumentTitle";
import cn from "@/helpers/cn";
import { preloadCoverLcpImage } from "@/helpers/feedLcpImage";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import imageKit from "@/helpers/imageKit";
import { readProfileBootstrap } from "@/helpers/readProfileBootstrap";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import useHideHeyVisibleLcpStandIns from "@/hooks/useHideHeyVisibleLcpStandIns";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import type { AccountLike } from "@/types/lensFragments";
import AccountFeedsPlaceholder from "./AccountFeedsPlaceholder";
import ProfileFeedHeader from "./ProfileFeedHeader";
import {
  PROFILE_AVATAR_CLASS,
  PROFILE_AVATAR_OVERLAP_CLASS,
  PROFILE_COVER_CLASS,
  PROFILE_DETAILS_CLASS,
  PROFILE_PAGE_IDENTITY_CARD_CLASS,
  PROFILE_PAGE_STACK_CLASS
} from "./profileLayout";

interface AccountPageShimmerProps {
  address?: string;
  coverPicture?: string;
  picture?: string;
  titleName?: string;
  username?: string;
}

const isFullAccount = (account: AccountLike): account is AccountFragment =>
  "createdAt" in account;

const resolveShimmerAvatarSrc = (picture?: string): string | undefined => {
  if (!picture?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(picture);
  if (!sanitized || sanitized === DEFAULT_AVATAR) {
    return undefined;
  }

  return imageKit(sanitized, TRANSFORMS.PROFILE_AVATAR);
};

const AccountPageShimmer = ({
  address: addressProp,
  coverPicture: coverPictureProp,
  picture: pictureProp,
  titleName: titleNameProp,
  username: usernameProp
}: AccountPageShimmerProps) => {
  const { t } = useLocale();
  const routeParams = useParams<{ address?: string; username?: string }>();
  const address = addressProp ?? routeParams.address;
  const username = usernameProp ?? routeParams.username;
  const { cachedAccount } = useAccountLinkStore();

  const profileBootstrap = useMemo(
    () => readProfileBootstrap({ address, username }),
    [address, username]
  );

  const cachedForRoute = useMemo(() => {
    if (!cachedAccount) {
      return null;
    }

    return accountMatchesProfileRoute(cachedAccount, { address, username })
      ? cachedAccount
      : null;
  }, [address, cachedAccount, username]);

  const cachedAccountInfo = cachedForRoute ? getAccount(cachedForRoute) : null;

  const displayName =
    titleNameProp ||
    profileBootstrap?.name ||
    cachedAccountInfo?.name ||
    username ||
    undefined;

  const resolvedUsername =
    username ||
    profileBootstrap?.username ||
    cachedAccountInfo?.username ||
    undefined;

  const avatarSrc =
    resolveShimmerAvatarSrc(pictureProp) ||
    resolveShimmerAvatarSrc(profileBootstrap?.picture) ||
    (cachedForRoute
      ? getAvatar(cachedForRoute, TRANSFORMS.PROFILE_AVATAR)
      : undefined);

  const coverPicture =
    coverPictureProp ||
    profileBootstrap?.coverPicture ||
    (cachedForRoute && isFullAccount(cachedForRoute)
      ? cachedForRoute.metadata?.coverPicture
      : undefined);

  useEffect(() => {
    if (!coverPicture) {
      return;
    }

    const { desktopSrc, isDefaultCover, mobileSrc } =
      resolveCoverSources(coverPicture);
    if (isDefaultCover) {
      return;
    }

    preloadCoverLcpImage(mobileSrc, desktopSrc);
  }, [coverPicture]);

  useHideHeyVisibleLcpStandIns(Boolean(coverPicture));

  const shimmerTitle = displayName
    ? buildPostShareTitle({
        name: displayName,
        username: resolvedUsername
      })
    : t("common.meta.defaultTitle");

  return (
    <PageLayoutFeed hideAuthButtons title={shimmerTitle}>
      <ProfileFeedHeader
        icon={<BackButton />}
        title={
          displayName ? (
            <span className="font-semibold text-base">{displayName}</span>
          ) : (
            <Skeleton className="h-5 w-32 rounded-control" />
          )
        }
      />
      <div className={PROFILE_PAGE_STACK_CLASS}>
        <Card className={PROFILE_PAGE_IDENTITY_CARD_CLASS} variant="panel">
          {coverPicture ? (
            <Cover
              className={PROFILE_COVER_CLASS}
              cover={coverPicture}
              preserveAspect
              priority
            />
          ) : (
            <div className="mx-auto" data-hey-lcp-media="">
              <Skeleton
                className={cn("aspect-[1350/400] w-full", PROFILE_COVER_CLASS)}
              />
            </div>
          )}
          <div className={PROFILE_DETAILS_CLASS}>
            <div className="flex items-end justify-between gap-2 sm:gap-3">
              <div className={PROFILE_AVATAR_OVERLAP_CLASS}>
                {avatarSrc ? (
                  <AvatarImage
                    alt=""
                    className={PROFILE_AVATAR_CLASS}
                    decoding="sync"
                    fetchPriority="high"
                    height={112}
                    src={avatarSrc}
                    width={112}
                  />
                ) : (
                  <Skeleton className={PROFILE_AVATAR_CLASS} />
                )}
              </div>
              <div className="mb-0.5 flex min-w-0 flex-1 flex-nowrap items-center justify-end gap-1 sm:gap-2">
                <Skeleton className="h-9 w-16 rounded-full sm:h-10 sm:w-24" />
                <Skeleton className="h-9 w-24 rounded-full sm:h-10 sm:w-28" />
                <Skeleton className="size-9 rounded-full sm:size-10" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="space-y-0.5">
                {displayName ? (
                  <div className="font-bold text-lg leading-tight sm:text-2xl">
                    {displayName}
                  </div>
                ) : (
                  <Skeleton className="h-5 w-1/3 rounded-control" />
                )}
                {resolvedUsername ? (
                  <div className="text-sm text-text-secondary leading-tight">
                    @{resolvedUsername}
                  </div>
                ) : (
                  <Skeleton className="h-4 w-1/4 rounded-control" />
                )}
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-4 w-28 rounded-full" />
              </div>
              <GraphStatsShimmer count={2} />
            </div>
          </div>
          <AccountFeedsPlaceholder />
        </Card>
        {displayName ? (
          <PageBreadcrumbs
            items={[
              { name: "Hey", path: "/" },
              {
                current: true,
                name: displayName,
                path: resolvedUsername
                  ? `/u/${resolvedUsername}`
                  : address
                    ? `/account/${address}`
                    : "/"
              }
            ]}
          />
        ) : null}
      </div>
    </PageLayoutFeed>
  );
};

export default AccountPageShimmer;
