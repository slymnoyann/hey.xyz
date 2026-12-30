import { memo, useEffect, useMemo } from "react";
import { useLocation } from "react-router";
import CommentFeedShimmer from "@/components/Comment/CommentFeedShimmer";
import GuestReplyPrompt from "@/components/Comment/GuestReplyPrompt";
import MemberReplyPrompt from "@/components/Comment/MemberReplyPrompt";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import PostDetailShimmer from "@/components/Shared/Shimmer/PostDetailShimmer";
import SidebarPostAuthorCardSkeleton from "@/components/Shared/Sidebar/SidebarPostAuthorCardSkeleton";
import Card from "@/components/Shared/UI/Card";
import { TRANSFORMS } from "@/data/constants";
import {
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage,
  resolveFeedLcpPreload
} from "@/helpers/feedLcpImage";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import { getOpenedPostPreview } from "@/helpers/navigation/openedPostPreview";
import { postViewTransitionName } from "@/helpers/navigation/postFeedViewTransition";
import {
  resolveBootstrapAvatar,
  resolveBootstrapLcpSources
} from "@/helpers/postBootstrapMedia";
import { isPostForRouteSlug, isRepost } from "@/helpers/postHelpers";
import { readPostBootstrap } from "@/helpers/readPostBootstrap";
import { useLocale } from "@/hooks/useLocale";
import { getPostShell } from "@/store/non-persisted/navigation/useNavigationShellStore";
import { usePostLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { POST_PAGE_CARD_CLASS } from "./postPageLayout";

/**
 * Sync Suspense fallback for feed → post. Never mounts Spinner / lazy chunks —
 * paints the tapped post itself (`openedPostPreview`), a warm shell from the
 * bootstrap, or else a quiet skeleton.
 */
const PostDetailNavFallback = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { cachedPost } = usePostLinkStore();
  const { currentAccount } = useAccountStore();
  const isQuotes = /\/posts\/[^/]+\/quotes\/?$/.test(pathname);
  const slug = pathname.match(/^\/posts\/([^/]+)/)?.[1];
  const postBootstrap = useMemo(() => readPostBootstrap({ slug }), [slug]);
  const bootstrapAvatar = resolveBootstrapAvatar(postBootstrap?.authorPicture);
  const bootstrapLcpSources = useMemo(
    () => resolveBootstrapLcpSources(postBootstrap?.image),
    [postBootstrap?.image]
  );
  const bootstrapLcpPreload = bootstrapLcpSources
    ? resolveFeedLcpPreload(
        bootstrapLcpSources.mobileSrc,
        bootstrapLcpSources.desktopSrc
      )
    : null;

  useEffect(() => {
    if (bootstrapLcpSources) {
      preloadFeedAttachmentLcpImage(
        bootstrapLcpSources.mobileSrc,
        bootstrapLcpSources.desktopSrc
      );
      return;
    }

    if (bootstrapAvatar) {
      preloadFeedLcpImage(bootstrapAvatar);
    }
  }, [bootstrapAvatar, bootstrapLcpSources]);

  const openedPost = useMemo(
    () =>
      (isPostForRouteSlug(cachedPost, slug) ? cachedPost : null) ??
      (slug ? getPostShell(slug) : null),
    [cachedPost, slug]
  );
  const cachedAuthorPost =
    openedPost && isRepost(openedPost) ? openedPost.repostOf : openedPost;

  // The card has nothing to say about the reader's own post.
  const isOwnPost =
    Boolean(currentAccount) &&
    cachedAuthorPost?.author.address.toLowerCase() ===
      currentAccount?.address.toLowerCase();

  const repliedPost =
    !isQuotes &&
    cachedAuthorPost?.__typename === "Post" &&
    !cachedAuthorPost.isDeleted
      ? cachedAuthorPost
      : null;

  const warmShell = useMemo(() => {
    // Tapped in a feed: the very post, drawn by the feed's own parts.
    const Preview = getOpenedPostPreview();

    if (openedPost && Preview) {
      return <Preview post={openedPost} />;
    }

    if (cachedAuthorPost) {
      const accountInfo = getAccount(cachedAuthorPost.author);
      const content = getPostData(cachedAuthorPost.metadata)?.content ?? "";
      const avatar = getAvatar(
        cachedAuthorPost.author,
        TRANSFORMS.AVATAR_SMALL
      );

      return (
        <PostDetailShimmer
          avatar={avatar}
          content={content}
          displayName={accountInfo.name}
          username={accountInfo.username}
          viewTransitionName={postViewTransitionName(cachedAuthorPost.id)}
        />
      );
    }

    if (postBootstrap?.content || postBootstrap?.authorName) {
      return (
        <PostDetailShimmer
          avatar={bootstrapAvatar}
          content={postBootstrap.content}
          displayName={postBootstrap.authorName}
          imageSizes={bootstrapLcpPreload?.imagesizes}
          imageSrc={bootstrapLcpPreload?.href}
          imageSrcSet={bootstrapLcpPreload?.imagesrcset}
          username={postBootstrap.authorUsername}
        />
      );
    }

    return <PostDetailShimmer />;
  }, [
    bootstrapAvatar,
    bootstrapLcpPreload,
    cachedAuthorPost,
    openedPost,
    postBootstrap
  ]);

  return (
    <PageLayoutFeed
      enableEnterAnimation={false}
      hideAuthButtons
      sidebarCards={isOwnPost ? null : <SidebarPostAuthorCardSkeleton />}
      skipMetaTags
      title={isQuotes ? t("post.quotes.title") : t("post.page.title")}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        title={isQuotes ? t("post.quotes.title") : t("post.page.title")}
      />
      <div className="flex flex-col">
        <Card className={POST_PAGE_CARD_CLASS}>
          {warmShell}
          {repliedPost ? <MemberReplyPrompt post={repliedPost} /> : null}
        </Card>
        {repliedPost ? <GuestReplyPrompt post={repliedPost} /> : null}
        {/*
          Same shape as PostPageShimmer: reserve the comment panel here too, so
          the handoff fallback → page shimmer → post does not grow the page
          twice (the panel used to appear only after the swap).
        */}
        {isQuotes ? null : <CommentFeedShimmer />}
      </div>
    </PageLayoutFeed>
  );
};

export default memo(PostDetailNavFallback);
