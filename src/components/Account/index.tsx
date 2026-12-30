import { useApolloClient } from "@apollo/client";
import { NoSymbolIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Navigate, useParams, useSearchParams } from "react-router";
import Custom404 from "@/components/Shared/404";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import BackButton from "@/components/Shared/BackButton";
import Cover, { resolveCoverSources } from "@/components/Shared/Cover";
import PageBreadcrumbs from "@/components/Shared/PageBreadcrumbs";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { PullToRefreshSlot } from "@/components/Shared/PullToRefreshIndicator";
import Card from "@/components/Shared/UI/Card";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { useProfileKeepAliveVisible } from "@/context/ProfileKeepAliveContext";
import { STATIC_IMAGES_URL, TRANSFORMS } from "@/data/constants";
import { AccountFeedType } from "@/data/enums";
import { isActivePremiumTier } from "@/data/premium";
import getAccount from "@/helpers//getAccount";
import isAccountDeleted from "@/helpers//isAccountDeleted";
import {
  ACCOUNT_FEED_TAB_QUERY_KEY,
  accountFeedTabToQuery,
  parseAccountFeedTabFromQuery
} from "@/helpers/accountFeedTabQuery";
import { accountMatchesProfileRoute } from "@/helpers/accountMatchesProfileRoute";
import { buildAccountFeedPostsRequest } from "@/helpers/buildAccountFeedPostsRequest";
import { buildPostShareTitle } from "@/helpers/buildPostDocumentTitle";
import { preloadCoverLcpImage } from "@/helpers/feedLcpImage";
import { resolveFeedPostsDocument } from "@/helpers/feedQueryDocuments";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import getAvatar from "@/helpers/getAvatar";
import {
  getBlockedByMeMessage,
  getBlockedMeMessage
} from "@/helpers/getBlockedMessage";
import { isHiddenProfileHandle } from "@/helpers/hiddenProfilePages";
import humanize from "@/helpers/humanize";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  accountIntentKey,
  getIntentFreshness
} from "@/helpers/navigation/intentFreshness";
import { isLandingPage } from "@/helpers/navigation/landing";
import { isLandingFeedFresh } from "@/helpers/navigation/prefetchLandingQueries";
import {
  ensurePinnedProfilePostId,
  prefetchPremiumTiers
} from "@/helpers/prefetchPremiumTiers";
import {
  readProfileBootstrap,
  toProfileBootstrapAccount
} from "@/helpers/readProfileBootstrap";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildProfileJsonLd } from "@/helpers/seo/buildJsonLd";
import {
  buildCanonicalUrl,
  buildMetaDescription,
  buildOembedDiscoveryUrl,
  resolveProfileCanonicalPath,
  resolveProfileOgPresentation
} from "@/helpers/seo/buildPageMeta";
import useClearHeyPrerenderWhenReady from "@/hooks/useClearHeyPrerenderWhenReady";
import useDelayedPending from "@/hooks/useDelayedPending";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import useHeyRouteLcpSettled from "@/hooks/useHeyRouteLcpSettled";
import useHideHeyVisibleLcpStandIns from "@/hooks/useHideHeyVisibleLcpStandIns";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import {
  type AccountFragment,
  type AnyPostFragment,
  PageSize,
  useAccountQuery,
  useAccountStatsQuery
} from "@/indexer/generated";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import {
  clearAccountShell,
  getAccountShell
} from "@/store/non-persisted/navigation/useNavigationShellStore";
import type { AccountLike } from "@/types/lensFragments";
import AccountFeedsPlaceholder from "./AccountFeedsPlaceholder";
import DeletedDetails from "./DeletedDetails";
import Details from "./Details";
import ProfileFeedHeader from "./ProfileFeedHeader";
import {
  PROFILE_COVER_CLASS,
  PROFILE_PAGE_CARD_CLASS,
  PROFILE_PAGE_IDENTITY_CARD_CLASS,
  PROFILE_PAGE_STACK_CLASS
} from "./profileLayout";
import AccountPageShimmer from "./Shimmer";

const isCustomCoverUrl = (cover?: string | null): boolean =>
  Boolean(cover && !resolveCoverSources(cover).isDefaultCover);

const AccountProfileFeeds = lazy(() =>
  firstScreenModule(
    "AccountProfileFeeds",
    () => import("./AccountProfileFeeds")
  )
);
const LightBox = lazy(() =>
  optionalImport(() => import("@/components/Shared/UI/LightBox"))
);

const isFullAccount = (account: AccountLike): account is AccountFragment =>
  "createdAt" in account;

interface ViewAccountProps {
  keepAliveAddress?: string;
  keepAliveUsername?: string;
}

const ViewAccount = ({
  keepAliveAddress,
  keepAliveUsername
}: ViewAccountProps = {}) => {
  const { t } = useLocale();
  const isProfileVisible = useProfileKeepAliveVisible();
  const routeParams = useParams<{
    address: string;
    username: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawProfileTab = searchParams.get(ACCOUNT_FEED_TAB_QUERY_KEY);
  const parsedProfileTab = parseAccountFeedTabFromQuery(rawProfileTab);
  const profileTabQuery =
    parsedProfileTab && parsedProfileTab !== AccountFeedType.Feed
      ? accountFeedTabToQuery(parsedProfileTab)
      : null;
  useEffect(() => {
    if (!rawProfileTab || profileTabQuery) {
      return;
    }

    const next = new URLSearchParams(searchParams);
    next.delete(ACCOUNT_FEED_TAB_QUERY_KEY);
    setSearchParams(next, { replace: true });
  }, [profileTabQuery, rawProfileTab, searchParams, setSearchParams]);
  const address = keepAliveAddress ?? routeParams.address;
  const username = keepAliveUsername ?? routeParams.username;
  // A hidden profile renders the 404 card and never asks for the account: its
  // metadata, feed and stats must not be fetched for a page nobody may read.
  const isHiddenProfile = isHiddenProfileHandle(username);
  const { cachedAccount, setCachedAccount } = useAccountLinkStore();
  const activeScrollContainerRef = useActiveScrollContainerRef();
  const shellAccount = useMemo(() => {
    if (address) {
      return getAccountShell(address);
    }
    if (username) {
      return getAccountShell(username);
    }
    return null;
  }, [address, username]);
  const [hasFeedsMountIntent, setHasFeedsMountIntent] = useState(false);
  const [hasUnlockedFeeds, setHasUnlockedFeeds] = useState(false);
  const [canEnrichSeo, setCanEnrichSeo] = useState(false);
  const [showCoverLightBox, setShowCoverLightBox] = useState(false);
  const apolloClient = useApolloClient();
  const profileBootstrap = useMemo(
    () =>
      isHiddenProfile ? null : readProfileBootstrap({ address, username }),
    [address, isHiddenProfile, username]
  );
  const bootstrapAccount = useMemo(
    () => toProfileBootstrapAccount(profileBootstrap),
    [profileBootstrap]
  );
  // Cold SSR bootstrap / prerender already paints the shell — skip rise-in
  // so it does not stack with the shell crossfade.
  // Server markup (rendered or hydrating) is already on screen too.
  const isHydrating = useIsHydrating();
  const [allowEnterAnimation, setAllowEnterAnimation] = useState(
    () =>
      !isHydrating &&
      !profileBootstrap &&
      !(
        typeof document !== "undefined" &&
        Boolean(document.querySelector("[data-hey-prerender]"))
      )
  );

  useEffect(() => {
    if (!isProfileVisible) {
      setAllowEnterAnimation(false);
    }
  }, [isProfileVisible]);

  const handleProfileTitleClick = useCallback(() => {
    scrollMainColumnToTop(activeScrollContainerRef?.current ?? null);
  }, [activeScrollContainerRef]);

  const handleShowCoverLightBox = useCallback(() => {
    setShowCoverLightBox(true);
  }, []);

  const handleCloseCoverLightBox = useCallback(() => {
    setShowCoverLightBox(false);
  }, []);

  const skipAccountQuery = isHiddenProfile || (address ? !address : !username);

  const intentKey = useMemo(
    () => accountIntentKey(address, username),
    [address, username]
  );
  // What is known about the account is painted at once, and past this window
  // it is asked for again behind it. It used to be held back instead: a profile
  // opened a second time was a page of grey boxes until the answer came.
  const isWarmShellStale = useMemo(
    () => getIntentFreshness(intentKey) === "stale",
    [intentKey]
  );

  const profileRouteParams = useMemo(
    () => ({ address, username }),
    [address, username]
  );

  const cachedForRoute = useMemo(() => {
    const candidate = cachedAccount ?? shellAccount;
    if (!candidate) {
      return null;
    }

    return accountMatchesProfileRoute(candidate, profileRouteParams)
      ? candidate
      : null;
  }, [cachedAccount, profileRouteParams, shellAccount]);

  const cachedFullAccount = useMemo(() => {
    if (!cachedForRoute || !isFullAccount(cachedForRoute)) {
      return null;
    }

    return cachedForRoute;
  }, [cachedForRoute]);

  const cachedLiteAccount = useMemo(() => {
    if (!cachedForRoute || isFullAccount(cachedForRoute)) {
      return null;
    }

    return cachedForRoute;
  }, [cachedForRoute]);

  const hasWarmAccountCache = Boolean(cachedFullAccount);

  const { data, error, loading, refetch } = useAccountQuery({
    fetchPolicy:
      hasWarmAccountCache && !isWarmShellStale
        ? "cache-first"
        : "cache-and-network",
    skip: skipAccountQuery,
    variables: {
      request: {
        ...(address
          ? { address }
          : { username: { localName: username as string } })
      }
    }
  });

  const handleRetryLoadAccount = useCallback(() => {
    void refetch();
  }, [refetch]);

  const resolvedAccount = data?.account ?? cachedFullAccount ?? null;
  // SSR bootstrap paints identity while AccountQuery is in flight. Drop it on
  // error or a confirmed miss so follow state is never guessed.
  const account =
    resolvedAccount ?? (!error && loading ? bootstrapAccount : null);
  const isColdLoad = !account && loading && !error;
  // Do not flash the page skeleton for a load that lands inside 300ms.
  const showColdSkeleton = useDelayedPending(isColdLoad, undefined, {
    immediateOnMount: true
  });
  useClearHeyPrerenderWhenReady(Boolean(username || address) && !isColdLoad);

  const accountAddressForStats = isHiddenProfile
    ? undefined
    : (account?.address ??
      cachedLiteAccount?.address ??
      profileBootstrap?.address);
  const feedAddressForMount = isHiddenProfile
    ? undefined
    : (account?.address ?? address ?? profileBootstrap?.address);

  useEffect(() => {
    setHasFeedsMountIntent(false);
    setHasUnlockedFeeds(false);
  }, [address, username]);

  const shouldWaitForCoverLcp =
    isLandingPage() &&
    (isCustomCoverUrl(profileBootstrap?.coverPicture) ||
      isCustomCoverUrl(cachedFullAccount?.metadata?.coverPicture) ||
      isCustomCoverUrl(account?.metadata?.coverPicture));
  const isRouteLcpSettled = useHeyRouteLcpSettled(shouldWaitForCoverLcp);
  const canUnlockFeeds =
    !shouldWaitForCoverLcp || isRouteLcpSettled || hasFeedsMountIntent;

  useEffect(() => {
    if (!feedAddressForMount || !canUnlockFeeds) {
      return;
    }

    setHasUnlockedFeeds(true);
  }, [canUnlockFeeds, feedAddressForMount]);

  const canMountFeeds = Boolean(feedAddressForMount) && hasUnlockedFeeds;
  const profileChromeReady = !shouldWaitForCoverLcp || isRouteLcpSettled;
  const canRenderTranslatedBio = profileChromeReady || hasUnlockedFeeds;

  const feedWarmthRef = useRef<{ key: string; warm: boolean }>({
    key: "",
    warm: false
  });
  const feedWarmthKey = feedAddressForMount ?? "";

  if (feedWarmthKey && feedWarmthRef.current.key !== feedWarmthKey) {
    let warm = false;

    try {
      warm =
        !isLandingFeedFresh(feedWarmthKey) &&
        Boolean(
          apolloClient.readQuery({
            query: resolveFeedPostsDocument("default"),
            variables: {
              request: buildAccountFeedPostsRequest(
                feedWarmthKey,
                AccountFeedType.Feed
              )
            }
          })?.posts
        );
    } catch {
      warm = false;
    }

    feedWarmthRef.current = { key: feedWarmthKey, warm };
  }

  useEffect(() => {
    if (!profileChromeReady || !accountAddressForStats) {
      return;
    }

    prefetchPremiumTiers([accountAddressForStats]);
    void ensurePinnedProfilePostId(accountAddressForStats);
  }, [accountAddressForStats, profileChromeReady]);

  useEffect(() => {
    if (!account?.address) {
      setCanEnrichSeo(false);
      return;
    }

    return scheduleIdle(() => setCanEnrichSeo(true), {
      delayMs: 3200,
      timeoutMs: 6000
    });
  }, [account?.address]);

  const { data: accountStatsData } = useAccountStatsQuery({
    fetchPolicy: "cache-first",
    skip: !canEnrichSeo || !accountAddressForStats,
    variables: { request: { account: accountAddressForStats } }
  });

  // Same Feed-tab request (PageSize.Ten) as AccountFeed / SEO JSON-LD.
  // Starts with bootstrap/route address so it runs in parallel with AccountQuery.
  const feedWarmRequest = useMemo(
    () =>
      feedAddressForMount
        ? buildAccountFeedPostsRequest(
            feedAddressForMount,
            AccountFeedType.Feed
          )
        : null,
    [feedAddressForMount]
  );

  const { data: seoFeedData } = useFeedPostsQuery({
    fetchPolicy: "cache-first",
    skip: !canMountFeeds || !feedWarmRequest,
    variables: {
      request: feedWarmRequest ?? {
        filter: {},
        pageSize: PageSize.Ten
      }
    }
  });

  const { expiry: premiumExpiry, tier: premiumTier } = usePremiumTier(
    canEnrichSeo ? accountAddressForStats : undefined
  );

  useEffect(() => {
    if (skipAccountQuery || !data?.account) {
      return;
    }
    setCachedAccount(null);
    if (address) {
      clearAccountShell(address);
    }
    if (username) {
      clearAccountShell(username);
    }
  }, [address, data?.account, setCachedAccount, skipAccountQuery, username]);

  const earlyCoverPicture =
    account?.metadata?.coverPicture ||
    profileBootstrap?.coverPicture ||
    undefined;

  useEffect(() => {
    if (!earlyCoverPicture) {
      return;
    }

    const { desktopSrc, isDefaultCover, mobileSrc } =
      resolveCoverSources(earlyCoverPicture);
    if (isDefaultCover) {
      return;
    }

    preloadCoverLcpImage(mobileSrc, desktopSrc);
  }, [earlyCoverPicture]);

  useHideHeyVisibleLcpStandIns(Boolean(earlyCoverPicture));

  useEffect(() => {
    if (!canMountFeeds) {
      return;
    }

    void import("./AccountProfileFeeds");
  }, [canMountFeeds]);

  const handleMountFeedsIntent = useCallback(() => {
    if (feedAddressForMount) {
      setHasFeedsMountIntent(true);
    }
  }, [feedAddressForMount]);

  const liteAccountInfo = cachedLiteAccount
    ? getAccount(cachedLiteAccount)
    : null;
  const shimmerPicture =
    profileBootstrap?.picture ||
    (cachedLiteAccount
      ? getAvatar(cachedLiteAccount, TRANSFORMS.PROFILE_AVATAR)
      : undefined);
  const shimmerCover =
    profileBootstrap?.coverPicture ||
    cachedFullAccount?.metadata?.coverPicture ||
    undefined;

  const coldShimmer = (
    <AccountPageShimmer
      coverPicture={shimmerCover}
      picture={shimmerPicture}
      titleName={profileBootstrap?.name ?? liteAccountInfo?.name ?? undefined}
      username={
        username ||
        profileBootstrap?.username ||
        cachedLiteAccount?.username?.localName ||
        undefined
      }
    />
  );

  if (isHiddenProfile) {
    return <Custom404 />;
  }

  if (!username && !address) {
    return coldShimmer;
  }

  if (isColdLoad) {
    return showColdSkeleton ? coldShimmer : null;
  }

  if (error && !account && isLensInputNotFoundError(error)) {
    return <Custom404 accountHandle={username} />;
  }

  if (error && !account) {
    return (
      <PageLayoutFeed hideAuthButtons title={t("shared.error.pageTitle")}>
        <ProfileFeedHeader
          icon={<BackButton />}
          title={t("shared.error.pageTitle")}
        />
        <Card className={PROFILE_PAGE_CARD_CLASS} variant="panel">
          <div className="space-y-4 p-5">
            <ErrorMessage
              error={error}
              onRetry={handleRetryLoadAccount}
              title={t("shared.error.title")}
            />
          </div>
        </Card>
      </PageLayoutFeed>
    );
  }

  if (!account) {
    // A handle that resolves to nothing is not a broken link: name it, so the
    // reader can spot the typo instead of reading a generic page 404.
    return <Custom404 accountHandle={username} />;
  }

  const accountInfo = getAccount(account);

  // Soft-canonicalize address URLs to /u/{username} when a Lens username exists.
  if (address && !username && accountInfo.link.startsWith("/u/")) {
    return <Navigate replace to={accountInfo.link} />;
  }

  const isDeleted = isAccountDeleted(account);
  const isBlockedByMe = account?.operations?.isBlockedByMe;
  const hasBlockedMe = account?.operations?.hasBlockedMe;

  const coverPicture =
    account.metadata?.coverPicture || `${STATIC_IMAGES_URL}/patterns/2.svg`;
  const coverSources = resolveCoverSources(coverPicture);
  const hasCustomCover = !coverSources.isDefaultCover;
  const expandedCoverSrc = coverSources.expandedSrc;
  const profileTitle = buildPostShareTitle({
    name: accountInfo.name,
    username: accountInfo.username
  });
  const profileDescription =
    buildMetaDescription(account.metadata?.bio) ?? profileTitle;
  const profileBasePath = resolveProfileCanonicalPath(account);
  const profileCanonicalPath = profileTabQuery
    ? `${profileBasePath}?tab=${profileTabQuery}`
    : profileBasePath;
  const profileCanonicalUrl = buildCanonicalUrl(profileCanonicalPath);
  const profileOg = resolveProfileOgPresentation(account);
  const profilePersonImage = getAvatar(account, TRANSFORMS.PROFILE_AVATAR);
  const bootstrapGraphStats =
    typeof profileBootstrap?.followers === "number" &&
    typeof profileBootstrap?.following === "number"
      ? {
          followers: profileBootstrap.followers,
          following: profileBootstrap.following
        }
      : null;
  const graphStats =
    accountStatsData?.accountStats?.graphFollowStats ?? bootstrapGraphStats;
  const feedStats = accountStatsData?.accountStats?.feedStats;
  const headerPostCount =
    typeof feedStats?.posts === "number"
      ? feedStats.posts
      : typeof profileBootstrap?.posts === "number"
        ? profileBootstrap.posts
        : null;
  const profileTwitterLabels = [
    typeof graphStats?.followers === "number"
      ? { label: "Followers", value: String(graphStats.followers) }
      : null,
    typeof headerPostCount === "number"
      ? { label: "Posts", value: String(headerPostCount) }
      : null,
    typeof graphStats?.following === "number"
      ? { label: "Following", value: String(graphStats.following) }
      : null
  ].filter((entry): entry is { label: string; value: string } =>
    Boolean(entry)
  );
  const profileRssUrl = `${profileCanonicalUrl.replace(/\/$/, "")}/rss`;
  const seoFeedPosts = (seoFeedData?.posts?.items ?? []) as AnyPostFragment[];
  const isVerified =
    isActivePremiumTier(premiumTier) &&
    isPremiumSubscriptionActive(premiumExpiry);
  const profileJsonLd = isDeleted
    ? undefined
    : buildProfileJsonLd(
        account,
        profileCanonicalPath,
        profilePersonImage,
        {
          comments: feedStats?.comments,
          followers: graphStats?.followers,
          following: graphStats?.following,
          posts: feedStats?.posts,
          quotes: feedStats?.quotes,
          reactions: feedStats?.reactions,
          reposts: feedStats?.reposts
        },
        {
          isVerified,
          posts: seoFeedPosts
        }
      );

  const renderAccountDetails = () => {
    if (isDeleted) return <DeletedDetails account={account} />;

    return (
      <Details
        account={account}
        canRenderTranslatedBio={canRenderTranslatedBio}
        enableProfileChrome={profileChromeReady}
        graphFollowStats={graphStats}
        hasBlockedMe={account?.operations?.hasBlockedMe || false}
        isAccountPending={!resolvedAccount}
        isBlockedByMe={account?.operations?.isBlockedByMe || false}
      />
    );
  };

  const renderEmptyState = () => {
    const message = isDeleted
      ? t("account.deleted")
      : isBlockedByMe
        ? getBlockedByMeMessage(account, t)
        : hasBlockedMe
          ? getBlockedMeMessage(account, t)
          : null;

    return (
      <EmptyState
        hideCard
        icon={<NoSymbolIcon className="size-icon-3xl" />}
        message={message}
      />
    );
  };

  return (
    <PageLayoutFeed
      canonicalPath={profileCanonicalPath}
      description={profileDescription}
      enableEnterAnimation={isProfileVisible && allowEnterAnimation}
      hideAuthButtons
      jsonLd={profileJsonLd}
      noIndex={false}
      oembedUrl={
        isDeleted ? undefined : buildOembedDiscoveryUrl(profileCanonicalUrl)
      }
      ogImage={profileOg.image}
      ogType="profile"
      profileUsername={accountInfo.username.replace(/^@/, "")}
      rssUrl={isDeleted ? undefined : profileRssUrl}
      skipMetaTags={!isProfileVisible}
      title={profileTitle}
      twitterCard={profileOg.twitterCard}
      twitterLabels={profileTwitterLabels}
    >
      <PullToRefreshSlot>
        <ProfileFeedHeader
          icon={<BackButton />}
          onTitleClick={handleProfileTitleClick}
          resetKey={account.address}
          subtitle={
            typeof headerPostCount === "number"
              ? `${humanize(headerPostCount)} ${
                  headerPostCount === 1 ? t("account.post") : t("account.posts")
                }`
              : undefined
          }
          title={
            <AccountNameWithPremiumBadge
              address={account.address}
              className="text-base"
              enablePremium={profileChromeReady}
              name={accountInfo.name}
            />
          }
          titleClickAriaLabel={t("post.page.scrollToTop")}
        />
        <div className={PROFILE_PAGE_STACK_CLASS}>
          <Card className={PROFILE_PAGE_IDENTITY_CARD_CLASS} variant="panel">
            <Cover
              className={PROFILE_COVER_CLASS}
              cover={coverPicture}
              expandLabel={t("account.viewCover")}
              onExpand={hasCustomCover ? handleShowCoverLightBox : undefined}
              preserveAspect
              priority
            />
            {expandedCoverSrc && showCoverLightBox ? (
              <Suspense fallback={null}>
                <LightBox
                  images={[expandedCoverSrc]}
                  onClose={handleCloseCoverLightBox}
                  show={showCoverLightBox}
                />
              </Suspense>
            ) : null}
            {renderAccountDetails()}
            {isDeleted || isBlockedByMe || hasBlockedMe ? (
              renderEmptyState()
            ) : resolvedAccount && canMountFeeds ? (
              <Suspense
                fallback={
                  <AccountFeedsPlaceholder address={resolvedAccount.address} />
                }
              >
                <AccountProfileFeeds
                  address={resolvedAccount.address}
                  hadWarmFeedCache={feedWarmthRef.current.warm}
                  username={accountInfo.username}
                />
              </Suspense>
            ) : (
              <div
                onFocus={handleMountFeedsIntent}
                onPointerDown={handleMountFeedsIntent}
              >
                <AccountFeedsPlaceholder address={account.address} />
              </div>
            )}
          </Card>
          {isDeleted ? null : (
            <PageBreadcrumbs
              items={[
                { name: "Hey", path: "/" },
                {
                  current: true,
                  name: accountInfo.name,
                  path: profileCanonicalPath
                }
              ]}
            />
          )}
        </div>
      </PullToRefreshSlot>
    </PageLayoutFeed>
  );
};

export default ViewAccount;
