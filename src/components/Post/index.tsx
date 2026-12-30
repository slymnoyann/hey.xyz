import { useApolloClient } from "@apollo/client";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import CommentFeedShimmer from "@/components/Comment/CommentFeedShimmer";
import GuestReplyPrompt from "@/components/Comment/GuestReplyPrompt";
import HiddenCommentsFeed from "@/components/Comment/HiddenCommentsFeed";
import MemberReplyPrompt from "@/components/Comment/MemberReplyPrompt";
import { OnchainGmSuppressionProvider } from "@/components/OnchainGm/OnchainGmSuppressionContext";
import Custom404 from "@/components/Shared/404";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageBreadcrumbs from "@/components/Shared/PageBreadcrumbs";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import SidebarPostAuthorCard from "@/components/Shared/Sidebar/SidebarPostAuthorCard";
import Card from "@/components/Shared/UI/Card";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import WarningMessage from "@/components/Shared/UI/WarningMessage";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import {
  PostCommentsProvider,
  useOptionalPostComments
} from "@/context/PostCommentsContext";
import { usePostKeepAliveVisible } from "@/context/PostKeepAliveContext";
import getAccount from "@/helpers//getAccount";
import getPostData from "@/helpers//getPostData";
import { isPostFromBlockedApp } from "@/helpers/blockedPostApps";
import { buildPostDocumentTitle } from "@/helpers/buildPostDocumentTitle";
import { resolvePostSeoKeywords } from "@/helpers/extractHashtagsFromContent";
import {
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage
} from "@/helpers/feedLcpImage";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import getPublicationTypeLabel from "@/helpers/getPublicationTypeLabel";
import { hapticPress } from "@/helpers/haptics";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";
import { isPostEmbeddable } from "@/helpers/isPostEmbeddable";
import { isPostInteractionValidationPermitted } from "@/helpers/isPostInteractionValidationPermitted";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import {
  getIntentFreshness,
  postIntentKey
} from "@/helpers/navigation/intentFreshness";
import { isLandingPage } from "@/helpers/navigation/landing";
import { navigateBackWithHistoryFallback } from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import {
  trackFeedToPostLatency,
  trackNavShellHit
} from "@/helpers/navScrollMetrics";
import { parseOnchainGmCommand } from "@/helpers/onchainGm/parseOnchainGmCommand";
import { openLoginModal } from "@/helpers/openLoginModal";
import { resolveBootstrapAvatar } from "@/helpers/postBootstrapMedia";
import {
  isPostForRouteSlug,
  isRepost,
  postHasRenderableBody
} from "@/helpers/postHelpers";
import { readPostBootstrap } from "@/helpers/readPostBootstrap";
import { refreshStalePostActionStats } from "@/helpers/refetchFeedPostActionStats";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import { resolvePostTitleContent } from "@/helpers/resolvePostTitleContent";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { resolvePostBreadcrumbTrail } from "@/helpers/seo/buildBreadcrumbTrail";
import { buildPostJsonLd } from "@/helpers/seo/buildJsonLd";
import {
  buildCanonicalUrl,
  buildMetaDescription,
  buildOembedDiscoveryUrl,
  buildPostVideoEmbedUrl,
  fitPlayerDimensions,
  resolvePostOgMedia,
  resolveTwitterCard
} from "@/helpers/seo/buildPageMeta";
import { useVisibilityChange } from "@/hooks/browserHooks";
import useClearHeyPrerenderWhenReady from "@/hooks/useClearHeyPrerenderWhenReady";
import useDelayedPending from "@/hooks/useDelayedPending";
import useHeyRouteLcpSettled from "@/hooks/useHeyRouteLcpSettled";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AnyPostFragment,
  PageSize,
  type PostFragment,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter,
  useHiddenCommentsQuery,
  usePostQuery
} from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import {
  clearPostShell,
  useNavigationShellStore
} from "@/store/non-persisted/navigation/useNavigationShellStore";
import { usePostLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";
import useHiddenCommentFeedStore from "@/store/non-persisted/post/useHiddenCommentFeedStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import FullPost from "./FullPost";
import { POST_PAGE_CARD_CLASS } from "./postPageLayout";
import PostPageShimmer from "./Shimmer";

const CommentFeed = lazy(() =>
  firstScreenModule(
    "CommentFeed",
    () => import("@/components/Comment/CommentFeed")
  )
);
const Quotes = lazy(() => import("./Quotes"));

const isTypingContext = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName.toLowerCase();

  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  return false;
};

interface ViewPostProps {
  keepAliveSlug?: string;
}

const ViewPost = ({ keepAliveSlug }: ViewPostProps = {}) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const documentVisible = useVisibilityChange();
  const navigate = useNavigate();
  const { hash, pathname } = useLocation();
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const slug = keepAliveSlug ?? routeSlug;
  const isPostVisible = usePostKeepAliveVisible();
  const { currentAccount } = useAccountStore();
  const { cachedPost, setCachedPost } = usePostLinkStore();
  const { postShellBySlug } = useNavigationShellStore();
  const { openCommentModal } = useNewPostModalStore();
  const { setQuotedPost } = usePostStore();
  const activeScrollContainerRef = useActiveScrollContainerRef();

  const handlePostTitleClick = useCallback(() => {
    scrollMainColumnToTop(activeScrollContainerRef?.current ?? null);
  }, [activeScrollContainerRef]);

  const showQuotes = pathname === `/posts/${slug}/quotes`;
  const intentKey = useMemo(() => postIntentKey(slug), [slug]);
  // Snapshot per slug: a refresh started on the click may resolve while this
  // page is mounting.
  const isWarmShellStale = useMemo(
    () => getIntentFreshness(intentKey) === "stale",
    [intentKey]
  );
  const shellPost =
    !isWarmShellStale && slug ? (postShellBySlug[slug] ?? null) : null;
  // The post just tapped is painted as the feed showed it a moment ago, however
  // old that is, and brought up to date in place. Leaving it out drew the page
  // twice: a stand-in with the very same post, then all of it anew, with every
  // picture back to grey.
  const matchingCachedPost = isPostForRouteSlug(cachedPost, slug)
    ? cachedPost
    : null;
  const warmPost = matchingCachedPost ?? shellPost;
  const hasWarmPostCache = Boolean(warmPost);
  // Overlay / warm cache / SSR bootstrap / prerender already paint a shell —
  // rise-in stacks badly with the shell crossfade.
  const postBootstrap = useMemo(() => readPostBootstrap({ slug }), [slug]);
  const warmPostLcpImage = warmPost ? resolvePostLcpImage(warmPost) : null;
  // Only on a landing: a post opened in the app brings its picture along, no
  // load event follows, and the wait always ran into its two-second timeout.
  // Counts, reply rights and the author's bio came that late.
  const shouldWaitForWarmPostLcp =
    isLandingPage() &&
    (Boolean(postBootstrap?.image) || Boolean(warmPostLcpImage));
  const isWarmPostLcpSettled = useHeyRouteLcpSettled(shouldWaitForWarmPostLcp);
  const canDeferPostNetwork = Boolean(
    warmPost &&
      postHasRenderableBody(warmPost) &&
      warmPostLcpImage &&
      !isWarmPostLcpSettled
  );
  // Server markup (rendered or hydrating) is already on screen, like the
  // PHP prerender: it never rises in.
  const isHydrating = useIsHydrating();
  const [enableEnterAnimation] = useState(
    () =>
      !isHydrating &&
      !hasWarmPostCache &&
      resolveDetailOverlayPortContent(pathname) == null &&
      !postBootstrap &&
      !(
        typeof document !== "undefined" &&
        Boolean(document.querySelector("[data-hey-prerender]"))
      )
  );

  const { data, error, loading, refetch } = usePostQuery({
    // Read some time ago: only the server's answer replaces what is shown.
    fetchPolicy: isWarmShellStale ? "network-only" : "cache-and-network",
    skip: !slug || canDeferPostNetwork,
    variables: { request: { post: slug } }
  });

  const handleRetryLoadPost = useCallback(() => {
    void refetch();
  }, [refetch]);

  const networkPost = isPostForRouteSlug(data?.post ?? undefined, slug)
    ? data?.post
    : undefined;
  const shouldKeepWarmBody = Boolean(
    warmPost &&
      postHasRenderableBody(warmPost) &&
      networkPost &&
      !postHasRenderableBody(networkPost)
  );

  useEffect(() => {
    if (!networkPost || shouldKeepWarmBody) {
      return;
    }
    setCachedPost(null);
    if (slug) {
      clearPostShell(slug);
    }
  }, [networkPost, setCachedPost, shouldKeepWarmBody, slug]);

  const post = shouldKeepWarmBody ? warmPost : (networkPost ?? warmPost);
  const isColdLoad = loading && !post;
  // Sub-300ms loads paint content without ever flashing the page skeleton.
  const showColdSkeleton = useDelayedPending(isColdLoad, undefined, {
    immediateOnMount: true
  });
  useClearHeyPrerenderWhenReady(Boolean(slug) && !isColdLoad);

  const didTrackShellHitRef = useRef(false);
  const targetPostIdForFreshness = post
    ? isRepost(post)
      ? (post.repostOf?.id ?? post.id)
      : post.id
    : null;

  // Kept-alive post details (e.g. returning from an author profile overlay or
  // switching back to the browser tab) silently revalidate stale action counts
  // and views in idle without flashing a skeleton or shifting scroll.
  useEffect(() => {
    if (!isPostVisible || !documentVisible || !targetPostIdForFreshness) {
      return;
    }

    return scheduleIdle(
      () => {
        void refreshStalePostActionStats(
          apolloClient,
          [targetPostIdForFreshness],
          { includeViews: true }
        ).catch(() => {});
      },
      { delayMs: 200, timeoutMs: 1000 }
    );
  }, [apolloClient, documentVisible, isPostVisible, targetPostIdForFreshness]);

  useEffect(() => {
    if (!slug || !post) {
      return;
    }

    if (!networkPost && !didTrackShellHitRef.current) {
      didTrackShellHitRef.current = true;
      trackNavShellHit("post");
    }

    trackFeedToPostLatency(slug);
  }, [networkPost, post, slug]);

  // Comments do not wait for the post image: their first page is usually already
  // answered (earlyPostData on a cold load, prefetchPostComments on a tap), and
  // holding ready rows behind a slow photo is the wait readers notice. Comment
  // images are lazy and low priority, so the post image keeps the connection.
  const commentsQueryEnabled = Boolean(post) && !showQuotes && !post?.isDeleted;
  const canMountComments = commentsQueryEnabled;
  const [isHiddenCommentsProbeEnabled, setHiddenCommentsProbeEnabled] =
    useState(false);

  useEffect(() => {
    if (!canMountComments) {
      setHiddenCommentsProbeEnabled(false);
      return;
    }

    // The hidden-comments probe is a second GraphQL call for a collapsed card.
    // Let the visible first page take the connection first.
    return scheduleIdle(() => setHiddenCommentsProbeEnabled(true), {
      delayMs: 250,
      timeoutMs: 500
    });
  }, [canMountComments]);

  useEffect(() => {
    if (!post) {
      return;
    }

    const lcpImage = resolvePostLcpImage(post);
    if (lcpImage?.kind === "image" || lcpImage?.kind === "video-poster") {
      preloadFeedAttachmentLcpImage(lcpImage.mobileSrc, lcpImage.desktopSrc);
      return;
    }

    if (lcpImage?.kind === "link-preview") {
      void import("@/helpers/warmLinkPreviewLcp").then(
        ({ warmLinkPreviewLcp }) => warmLinkPreviewLcp(lcpImage.linkPreviewUrl)
      );
      return;
    }

    const avatarSrc = resolveBootstrapAvatar(
      post.author?.metadata?.picture ?? undefined
    );
    if (avatarSrc) {
      preloadFeedLcpImage(avatarSrc);
    }
  }, [post]);

  useMainColumnScrollLock(isColdLoad, isColdLoad);

  useLayoutEffect(() => {
    if (!isPostDetailOverlayPath(pathname) || isColdLoad || !post) {
      return;
    }

    const overlayRoot = activeScrollContainerRef?.current;

    if (!overlayRoot) {
      return;
    }

    // Next frame, not mid-commit: focus() forces a synchronous layout of the
    // whole page while React is still committing the post.
    const frame = requestAnimationFrame(() => {
      const backButton = overlayRoot.querySelector<HTMLElement>(
        "[data-post-overlay-back]"
      );

      backButton?.focus({
        focusVisible: false,
        preventScroll: true
      } as FocusOptions);
    });

    return () => cancelAnimationFrame(frame);
  }, [activeScrollContainerRef, isColdLoad, pathname, post]);

  useEffect(() => {
    if (!slug || showQuotes || hash !== "#comment" || !post) {
      return;
    }

    const targetPost = isRepost(post) ? post.repostOf : post;

    if (!targetPost) {
      return;
    }

    let innerRaf = 0;
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(() => {
        if (!currentAccount) {
          openLoginModal();
          return;
        }

        setQuotedPost(undefined);
        openCommentModal(targetPost);
      });
    });

    return () => {
      cancelAnimationFrame(outerRaf);
      cancelAnimationFrame(innerRaf);
    };
  }, [
    currentAccount,
    hash,
    openCommentModal,
    post,
    setQuotedPost,
    showQuotes,
    slug
  ]);

  useEffect(() => {
    if (!isPostVisible) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }

      if (isTypingContext(event.target)) {
        return;
      }

      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
        )
      ) {
        return;
      }

      navigateBackWithHistoryFallback(navigate);
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isPostVisible, navigate]);

  // Hidden comments toggle — query as soon as the root post id is known.
  // Other Lens clients show this whenever Hidden refs exist; do not idle-defer.
  const {
    clearPendingHiddenComments,
    hiddenCommentsProbeGeneration,
    pendingHiddenCommentsPostId,
    setShowHiddenComments
  } = useHiddenCommentFeedStore();
  const hiddenCommentsTargetPostId = useMemo(() => {
    if (!post || showQuotes || post.isDeleted) {
      return "";
    }

    return isRepost(post) ? (post.repostOf?.id ?? post.id) : post.id;
  }, [post, showQuotes]);

  useEffect(() => {
    if (!hiddenCommentsTargetPostId) {
      return;
    }

    setShowHiddenComments(false);
  }, [hiddenCommentsTargetPostId, setShowHiddenComments]);

  const { data: hiddenCommentsData, refetch: refetchHiddenComments } =
    useHiddenCommentsQuery({
      fetchPolicy: "cache-and-network",
      skip: !hiddenCommentsTargetPostId || !isHiddenCommentsProbeEnabled,
      variables: {
        request: {
          pageSize: PageSize.Ten,
          referencedPost: hiddenCommentsTargetPostId,
          referenceTypes: [PostReferenceType.CommentOn],
          relevancyFilter: ReferenceRelevancyFilter.All,
          visibilityFilter: PostVisibilityFilter.Hidden
        }
      }
    });

  useEffect(() => {
    if (hiddenCommentsProbeGeneration === 0 || !hiddenCommentsTargetPostId) {
      return;
    }

    void refetchHiddenComments();
  }, [
    hiddenCommentsProbeGeneration,
    hiddenCommentsTargetPostId,
    refetchHiddenComments
  ]);

  const probeHiddenCount =
    hiddenCommentsData?.postReferences.items?.length ?? 0;

  const hasHiddenComments = useMemo(() => {
    if (
      pendingHiddenCommentsPostId &&
      pendingHiddenCommentsPostId === hiddenCommentsTargetPostId
    ) {
      return true;
    }

    return probeHiddenCount > 0;
  }, [
    hiddenCommentsTargetPostId,
    pendingHiddenCommentsPostId,
    probeHiddenCount
  ]);

  useEffect(() => {
    if (!pendingHiddenCommentsPostId || !hiddenCommentsData) {
      return;
    }

    if (pendingHiddenCommentsPostId !== hiddenCommentsTargetPostId) {
      return;
    }

    if (probeHiddenCount > 0) {
      clearPendingHiddenComments();
    }
  }, [
    clearPendingHiddenComments,
    hiddenCommentsData,
    hiddenCommentsTargetPostId,
    pendingHiddenCommentsPostId,
    probeHiddenCount
  ]);

  if (!slug) {
    return <PostPageShimmer isQuotes={showQuotes} slug={slug} />;
  }

  // Keep the outgoing page on screen during the delay budget instead of
  // replacing it with a skeleton that may only live for two frames.
  if (isColdLoad) {
    return showColdSkeleton ? (
      <PostPageShimmer isQuotes={showQuotes} slug={slug} />
    ) : null;
  }

  if (error && !post && isLensInputNotFoundError(error)) {
    return <Custom404 />;
  }

  if (error && !post) {
    return (
      <PageLayoutFeed hideAuthButtons title={t("post.page.title")}>
        <MobileScrollLinkedPageHeader
          flatTop
          icon={<BackButton />}
          title={t("post.page.title")}
        />
        <Card className={POST_PAGE_CARD_CLASS}>
          <div className="space-y-4 p-5">
            <ErrorMessage
              error={error}
              onRetry={handleRetryLoadPost}
              title={t("post.page.failedToLoad")}
            />
          </div>
        </Card>
      </PageLayoutFeed>
    );
  }

  if (!post) {
    return <Custom404 />;
  }

  const targetPost = (isRepost(post) ? post.repostOf : post) as PostFragment;

  // Posts from a blocked Lens app (Gallery Publisher) never open, same as
  // the 404 `public/og/post.php` answers to a crawler for that slug.
  if (isPostFromBlockedApp(post, targetPost)) {
    return <Custom404 />;
  }

  if (showQuotes) {
    return (
      <ViewPostDetail
        canMountComments={false}
        currentAccount={currentAccount}
        enableEnterAnimation={enableEnterAnimation}
        handlePostTitleClick={handlePostTitleClick}
        hasHiddenComments={hasHiddenComments}
        isPostLoading={loading}
        post={post}
        showQuotes
        slug={slug}
        targetPost={targetPost}
      />
    );
  }

  return (
    <PostCommentsProvider
      enabled={commentsQueryEnabled}
      postId={targetPost.id}
      threadRootPost={targetPost}
    >
      <ViewPostDetail
        canMountComments={canMountComments}
        currentAccount={currentAccount}
        enableEnterAnimation={enableEnterAnimation}
        handlePostTitleClick={handlePostTitleClick}
        hasHiddenComments={hasHiddenComments}
        isPostLoading={loading}
        post={post}
        showQuotes={false}
        slug={slug}
        targetPost={targetPost}
      />
    </PostCommentsProvider>
  );
};

interface ViewPostDetailProps {
  canMountComments: boolean;
  currentAccount: ReturnType<typeof useAccountStore>["currentAccount"];
  enableEnterAnimation: boolean;
  handlePostTitleClick: () => void;
  hasHiddenComments: boolean;
  isPostLoading: boolean;
  post: AnyPostFragment;
  showQuotes: boolean;
  slug: string;
  targetPost: PostFragment;
}

const ViewPostDetail = ({
  canMountComments,
  currentAccount,
  enableEnterAnimation,
  handlePostTitleClick,
  hasHiddenComments,
  isPostLoading,
  post,
  showQuotes,
  slug,
  targetPost
}: ViewPostDetailProps) => {
  const { t } = useLocale();
  const isPostVisible = usePostKeepAliveVisible();
  const postComments = useOptionalPostComments();
  const { openCommentModal } = useNewPostModalStore();
  const { setQuotedPost } = usePostStore();
  const targetPostData = getPostData(targetPost.metadata);
  const suppressedOnchainGmNetworkId =
    parseOnchainGmCommand(targetPostData?.content)?.networkId ?? null;
  const canComment = isPostInteractionValidationPermitted(
    targetPost,
    targetPost.operations?.canComment
  );
  const commentBlockedByValidation =
    targetPost.operations?.canComment?.__typename ===
    "PostOperationValidationFailed";
  const accountInfo = getAccount(targetPost.author);
  const postContent = targetPostData?.content ?? "";
  const hidesFromGuests = !post.isDeleted && !isPostEmbeddable(targetPost);
  const metaDescription = hidesFromGuests
    ? `Post by ${accountInfo.username}`
    : (buildMetaDescription(postContent) ??
      buildMetaDescription(targetPostData?.title) ??
      t("common.meta.defaultDescription"));
  const postTitle = buildPostDocumentTitle({
    content: resolvePostTitleContent(targetPost),
    fallbackTitle: formatTranslation(t("post.page.documentTitle"), {
      type: getPublicationTypeLabel(targetPost.__typename ?? "Post"),
      username: accountInfo.username
    }),
    name: accountInfo.name,
    username: accountInfo.username
  });
  const pageTitle = showQuotes
    ? formatTranslation(t("post.quotes.documentTitle"), {
        username: accountInfo.username
      })
    : postTitle;
  // Quotes is a thin collection UI — canonicalize to the parent post and noindex.
  // Repost permalinks canonicalize to the original post (X-like).
  const originalSlug = targetPost.slug?.toString().trim() || slug;
  const canonicalPath = `/posts/${originalSlug}`;
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const ogMedia = resolvePostOgMedia(post);
  const ogImage = ogMedia.image;
  const playerSize =
    ogMedia.videoWidth && ogMedia.videoHeight
      ? fitPlayerDimensions(ogMedia.videoWidth, ogMedia.videoHeight)
      : undefined;
  const seoComments = postComments?.heyRelevantComments.slice(0, 10);
  const jsonLd =
    showQuotes || post.isDeleted || hidesFromGuests
      ? undefined
      : buildPostJsonLd(post, canonicalPath, ogMedia, {
          comments: seoComments
        });
  const stats = targetPost.__typename === "Post" ? targetPost.stats : undefined;
  const publishedTime =
    targetPost.__typename === "Post" && targetPost.timestamp
      ? new Date(targetPost.timestamp).toISOString()
      : undefined;
  const breadcrumbItems = useMemo(() => {
    if (post.isDeleted) {
      return [];
    }

    const trail = resolvePostBreadcrumbTrail(post, canonicalPath);
    if (showQuotes) {
      return [
        ...trail.map((item) => ({ name: item.name, path: item.path })),
        {
          current: true,
          name: t("post.quotes.title"),
          path: `${canonicalPath}/quotes`
        }
      ];
    }

    return trail.map((item, index) => ({
      current: index === trail.length - 1,
      name: item.name,
      path: item.path
    }));
  }, [canonicalPath, post, showQuotes, t]);

  const twitterLabels = [
    publishedTime ? { label: "Posted At", value: publishedTime } : null,
    stats ? { label: "Likes", value: String(stats.upvotes ?? 0) } : null,
    stats ? { label: "Replies", value: String(stats.comments ?? 0) } : null,
    stats ? { label: "Reposts", value: String(stats.reposts ?? 0) } : null
  ].filter((entry): entry is { label: string; value: string } =>
    Boolean(entry)
  );
  const articleTags = useMemo(() => {
    if (targetPost.__typename !== "Post") {
      return undefined;
    }

    const keywords = resolvePostSeoKeywords(
      "tags" in targetPost.metadata ? targetPost.metadata.tags : undefined,
      getPostData(targetPost.metadata)?.content
    );

    return keywords.length > 0 ? keywords : undefined;
  }, [targetPost]);

  return (
    <PageLayoutFeed
      articleModifiedTime={publishedTime}
      articlePublishedTime={publishedTime}
      articleTags={hidesFromGuests ? undefined : articleTags}
      canonicalPath={canonicalPath}
      description={metaDescription}
      enableEnterAnimation={isPostVisible && enableEnterAnimation}
      hideAuthButtons
      jsonLd={jsonLd}
      noFollow={showQuotes || hidesFromGuests}
      noIndex={showQuotes || Boolean(post.isDeleted) || hidesFromGuests}
      oembedUrl={
        showQuotes || post.isDeleted || hidesFromGuests
          ? undefined
          : buildOembedDiscoveryUrl(canonicalUrl)
      }
      ogImage={hidesFromGuests ? undefined : ogImage}
      ogImages={
        hidesFromGuests || ogMedia.images.length === 0
          ? undefined
          : ogMedia.images
      }
      ogImageTags={
        hidesFromGuests || ogMedia.imageTags.length === 0
          ? undefined
          : ogMedia.imageTags
      }
      ogType="article"
      ogVideo={hidesFromGuests ? undefined : ogMedia.video}
      ogVideoHeight={hidesFromGuests ? undefined : ogMedia.videoHeight}
      ogVideoWidth={hidesFromGuests ? undefined : ogMedia.videoWidth}
      profileUsername={accountInfo.username.replace(/^@/, "")}
      sidebarCards={
        isPostVisible && !post.isDeleted ? (
          <SidebarPostAuthorCard
            account={targetPost.author}
            isPostLoading={isPostLoading}
          />
        ) : null
      }
      skipMetaTags={!isPostVisible}
      title={pageTitle}
      twitterCard={resolveTwitterCard(
        hidesFromGuests ? "" : ogImage,
        hidesFromGuests ? false : ogMedia.hasContentMedia
      )}
      twitterLabels={hidesFromGuests ? undefined : twitterLabels}
      twitterPlayer={
        hidesFromGuests || !ogMedia.video
          ? undefined
          : buildPostVideoEmbedUrl(slug)
      }
      twitterPlayerHeight={hidesFromGuests ? undefined : playerSize?.height}
      twitterPlayerWidth={hidesFromGuests ? undefined : playerSize?.width}
    >
      {showQuotes ? (
        <OnchainGmSuppressionProvider networkId={suppressedOnchainGmNetworkId}>
          <Suspense fallback={null}>
            <Quotes
              breadcrumbItems={breadcrumbItems}
              onTitleClick={handlePostTitleClick}
              post={targetPost}
            />
          </Suspense>
        </OnchainGmSuppressionProvider>
      ) : (
        <>
          <MobileScrollLinkedPageHeader
            flatTop
            icon={<BackButton />}
            onTitleClick={handlePostTitleClick}
            title={t("post.page.title")}
            titleClickAriaLabel={t("post.page.scrollToTop")}
          />
          {/* One continuous column: the post, the reply prompt and the replies
              meet on hairlines instead of 20px grey gaps that split the
              conversation into three unrelated cards. */}
          <div className="flex flex-col">
            <Card className={POST_PAGE_CARD_CLASS}>
              <PageBreadcrumbs items={breadcrumbItems} />
              <FullPost key={post?.id} post={post} />
              {targetPost.__typename === "Post" && !post.isDeleted ? (
                <MemberReplyPrompt
                  onReply={() => {
                    hapticPress();
                    setQuotedPost(undefined);
                    openCommentModal(targetPost);
                  }}
                  post={targetPost}
                />
              ) : null}
            </Card>
            {currentAccount && !canComment && commentBlockedByValidation ? (
              <div className="border-border-subtle border-t bg-surface-raised p-4">
                <WarningMessage
                  message={t("post.page.cannotCommentMessage")}
                  title={t("post.page.cannotCommentTitle")}
                />
              </div>
            ) : null}
            {post.isDeleted || post.__typename !== "Post" ? null : (
              <GuestReplyPrompt post={post} />
            )}
            {post.isDeleted ? null : (
              <OnchainGmSuppressionProvider
                networkId={suppressedOnchainGmNetworkId}
              >
                {canMountComments ? (
                  <Suspense fallback={<CommentFeedShimmer />}>
                    <div id="post-comments">
                      <CommentFeed
                        loadingPlaceholder={<CommentFeedShimmer />}
                        postId={targetPost.id}
                        threadRootPost={targetPost}
                      />
                    </div>
                  </Suspense>
                ) : (
                  <CommentFeedShimmer />
                )}
                <HiddenCommentsFeed hasHiddenComments={hasHiddenComments} />
              </OnchainGmSuppressionProvider>
            )}
          </div>
        </>
      )}
    </PageLayoutFeed>
  );
};

export default ViewPost;
