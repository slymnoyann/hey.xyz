import { useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import {
  PROFILE_COVER_CLASS,
  PROFILE_PAGE_SHELL_CLASS
} from "@/components/Account/profileLayout";
import Custom404 from "@/components/Shared/404";
import BackButton from "@/components/Shared/BackButton";
import Cover, { resolveCoverSources } from "@/components/Shared/Cover";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageBreadcrumbs from "@/components/Shared/PageBreadcrumbs";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Card from "@/components/Shared/UI/Card";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import WarningMessage from "@/components/Shared/UI/WarningMessage";
import { GroupPageAddressContext } from "@/context/GroupPageAddressContext";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { STATIC_IMAGES_URL } from "@/data/constants";
import { GroupProfileFeedType } from "@/data/enums";
import { buildGroupFeedPostsRequest } from "@/helpers/buildGroupFeedPostsRequest";
import { preloadCoverLcpImage } from "@/helpers/feedLcpImage";
import { getGroupPath } from "@/helpers/groupSlugs";
import { hapticSelection } from "@/helpers/haptics";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { readGroupBootstrap } from "@/helpers/readGroupBootstrap";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildGroupJsonLd } from "@/helpers/seo/buildJsonLd";
import {
  buildCanonicalUrl,
  buildMetaDescription,
  buildOembedDiscoveryUrl,
  resolveGroupOgImage
} from "@/helpers/seo/buildPageMeta";
import useClearHeyPrerenderWhenReady from "@/hooks/useClearHeyPrerenderWhenReady";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import useGroupRouteAddress from "@/hooks/useGroupRouteAddress";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import {
  type AnyPostFragment,
  PageSize,
  useGroupQuery,
  useGroupStatsQuery
} from "@/indexer/generated";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Details from "./Details";
import GroupProfileFeeds from "./GroupProfileFeeds";
import GroupPageShimmer from "./Shimmer";

const ViewGroup = () => {
  const { locale, t } = useLocale();
  const { address, notFound } = useGroupRouteAddress();
  const { currentAccount } = useAccountStore();
  const { setRouteComposerFeed } = useComposerRouteFeedStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const { data, loading, error, refetch } = useGroupQuery({
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    skip: !address,
    variables: { request: { group: address } }
  });

  const group = data?.group;
  const isColdLoad = loading && !group;
  useClearHeyPrerenderWhenReady(Boolean(address) && !isColdLoad);
  const groupBootstrap = useMemo(
    () => readGroupBootstrap({ address }),
    [address]
  );
  const earlyCoverPicture =
    group?.metadata?.coverPicture ||
    groupBootstrap?.coverPicture ||
    groupBootstrap?.image ||
    "";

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

  const feedAddress = group?.feed?.address;

  const { data: groupStatsData } = useGroupStatsQuery({
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    skip: !address,
    variables: { request: { group: address as string } }
  });

  const seoFeedRequest = useMemo(() => {
    if (!feedAddress) {
      return null;
    }

    return buildGroupFeedPostsRequest(feedAddress, GroupProfileFeedType.Feed);
  }, [feedAddress]);

  const { data: seoFeedData } = useFeedPostsQuery({
    fetchPolicy: "cache-first",
    skip: !seoFeedRequest,
    variables: {
      request: seoFeedRequest ?? {
        filter: {},
        pageSize: PageSize.Ten
      }
    }
  });

  const handleRetryLoadGroup = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleGroupTitleClick = useCallback(() => {
    hapticSelection();
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  useMainColumnScrollLock(isColdLoad, isColdLoad);

  const isMember = group?.operations?.isMember ?? false;
  const isBanned = group?.operations?.isBanned ?? false;

  useLayoutEffect(() => {
    const feedAddr = group?.feed?.address;
    if (!feedAddr || !currentAccount || !isMember || isBanned) {
      return undefined;
    }

    setRouteComposerFeed(feedAddr, group?.address);

    return () => {
      setRouteComposerFeed(undefined);
    };
  }, [
    currentAccount,
    group?.address,
    group?.feed?.address,
    isBanned,
    isMember,
    setRouteComposerFeed
  ]);

  if (notFound) {
    return <Custom404 />;
  }

  if (!address || isColdLoad) {
    return <GroupPageShimmer />;
  }

  if (error && !group && isLensInputNotFoundError(error)) {
    return <Custom404 />;
  }

  if (error && !group) {
    return (
      <PageLayoutFeed title={t("shared.error.pageTitle")}>
        <MobileScrollLinkedPageHeader
          flatTop
          icon={<BackButton />}
          title={t("shared.error.pageTitle")}
        />
        <Card className={PROFILE_PAGE_SHELL_CLASS}>
          <div className="space-y-4 p-5">
            <ErrorMessage
              error={error}
              onRetry={handleRetryLoadGroup}
              title={t("shared.error.title")}
            />
          </div>
        </Card>
      </PageLayoutFeed>
    );
  }

  if (!group) {
    return <Custom404 />;
  }

  // Same name the details card shows: a catalog community reads "Kripto" in
  // the body, so the sticky header, tab title and breadcrumb must not say
  // "Crypto".
  const groupName =
    resolveSuggestedGroupCopy(group.address, locale)?.name ||
    group.metadata?.name ||
    t("navbar.groups");
  const groupTitle = `${groupName} • Hey`;
  const members = groupStatsData?.groupStats?.totalMembers;
  const bioDescription =
    buildMetaDescription(group.metadata?.description) ??
    t("common.meta.defaultDescription");
  const groupDescription =
    typeof members === "number"
      ? truncatePlainTextForShare(
          `${members} members · ${
            markdownToPlainText(group.metadata?.description ?? "") ||
            bioDescription
          }`,
          160
        )
      : bioDescription;
  const groupCanonicalPath = getGroupPath(address);
  const groupOgImage = resolveGroupOgImage(
    group.metadata?.coverPicture,
    group.metadata?.icon
  );
  const seoFeedPosts = (seoFeedData?.posts?.items ?? []) as AnyPostFragment[];
  const groupJsonLd = buildGroupJsonLd(
    group,
    groupCanonicalPath,
    groupOgImage,
    {
      members,
      posts: seoFeedPosts
    }
  );
  const groupCanonicalUrl = buildCanonicalUrl(groupCanonicalPath);
  const hasCover = Boolean(group.metadata?.coverPicture?.trim());
  const groupTwitterLabels =
    typeof members === "number"
      ? [{ label: "Members", value: String(members) }]
      : undefined;

  return (
    <PageLayoutFeed
      canonicalPath={groupCanonicalPath}
      description={groupDescription}
      jsonLd={groupJsonLd}
      oembedUrl={buildOembedDiscoveryUrl(groupCanonicalUrl)}
      ogImage={groupOgImage}
      title={groupTitle}
      twitterCard={hasCover ? "summary_large_image" : "summary"}
      twitterLabels={groupTwitterLabels}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleGroupTitleClick}
        resetKey={group.address}
        solidStickyBackground
        title={groupName}
        titleClassName="font-bold"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_PAGE_SHELL_CLASS}>
        <Cover
          className={PROFILE_COVER_CLASS}
          cover={
            group.metadata?.coverPicture ||
            `${STATIC_IMAGES_URL}/patterns/2.svg`
          }
          priority={hasCover}
        />
        <Details group={group} />
        {isBanned && (
          <WarningMessage
            message={t("group.banned.message")}
            title={t("group.banned.title")}
          />
        )}
        {group.feed?.address ? (
          <GroupPageAddressContext value={group.address}>
            <GroupProfileFeeds
              feed={group.feed.address}
              groupAddress={group.address}
            />
          </GroupPageAddressContext>
        ) : null}
        <PageBreadcrumbs
          items={[
            { name: "Hey", path: "/" },
            { current: true, name: groupName, path: groupCanonicalPath }
          ]}
        />
      </div>
    </PageLayoutFeed>
  );
};

export default ViewGroup;
