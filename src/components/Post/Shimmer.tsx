import { useEffect, useMemo } from "react";
import CommentFeedShimmer from "@/components/Comment/CommentFeedShimmer";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import PostDetailShimmer from "@/components/Shared/Shimmer/PostDetailShimmer";
import SidebarPostAuthorCardSkeleton from "@/components/Shared/Sidebar/SidebarPostAuthorCardSkeleton";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import { buildPostDocumentTitle } from "@/helpers/buildPostDocumentTitle";
import cn from "@/helpers/cn";
import {
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage,
  resolveFeedLcpPreload
} from "@/helpers/feedLcpImage";
import getAccount from "@/helpers/getAccount";
import getPostData from "@/helpers/getPostData";
import {
  resolveBootstrapAvatar,
  resolveBootstrapLcpSources
} from "@/helpers/postBootstrapMedia";
import { isRepost } from "@/helpers/postHelpers";
import { readPostBootstrap } from "@/helpers/readPostBootstrap";
import { resolvePostTitleContent } from "@/helpers/resolvePostTitleContent";
import { buildMetaDescription } from "@/helpers/seo/buildPageMeta";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { usePostLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import FullPost from "./FullPost";
import { POST_PAGE_CARD_CLASS } from "./postPageLayout";

interface PostPageShimmerProps {
  isQuotes?: boolean;
  /** When true, never mount FullPost (Suspense fallback must not remount it). */
  preferSkeleton?: boolean;
  slug?: string;
}

const PostPageShimmer = ({
  isQuotes = false,
  preferSkeleton = false,
  slug
}: PostPageShimmerProps) => {
  const { t } = useLocale();
  const { cachedPost } = usePostLinkStore();
  const isSignedIn = Boolean(useAccountStore().currentAccount);
  const postBootstrap = useMemo(() => readPostBootstrap({ slug }), [slug]);

  const cachedAuthorPost = useMemo(() => {
    if (!cachedPost) {
      return null;
    }

    return isRepost(cachedPost) ? cachedPost.repostOf : cachedPost;
  }, [cachedPost]);

  const shimmerTitle = useMemo(() => {
    if (cachedAuthorPost) {
      const accountInfo = getAccount(cachedAuthorPost.author);

      if (isQuotes) {
        return formatTranslation(t("post.quotes.documentTitle"), {
          username: accountInfo.username
        });
      }

      return buildPostDocumentTitle({
        content: resolvePostTitleContent(cachedAuthorPost),
        fallbackTitle: t("common.meta.defaultTitle"),
        name: accountInfo.name,
        username: accountInfo.username
      });
    }

    if (postBootstrap?.authorUsername) {
      if (isQuotes) {
        return formatTranslation(t("post.quotes.documentTitle"), {
          username: postBootstrap.authorUsername
        });
      }

      return buildPostDocumentTitle({
        fallbackTitle: t("common.meta.defaultTitle"),
        name: postBootstrap.authorName,
        username: postBootstrap.authorUsername
      });
    }

    return isQuotes ? t("post.quotes.title") : t("common.meta.defaultTitle");
  }, [cachedAuthorPost, isQuotes, postBootstrap, t]);

  const shimmerDescription = useMemo(() => {
    if (cachedAuthorPost) {
      return buildMetaDescription(
        getPostData(cachedAuthorPost.metadata)?.content ?? ""
      );
    }

    if (postBootstrap?.content) {
      return buildMetaDescription(postBootstrap.content);
    }

    return undefined;
  }, [cachedAuthorPost, postBootstrap]);

  useEffect(() => {
    try {
      umami.track("nav_shimmer_cache_hit", {
        hit: cachedAuthorPost ? "hit" : postBootstrap ? "bootstrap" : "miss"
      });
    } catch {
      //
    }
  }, [cachedAuthorPost, postBootstrap]);

  const bootstrapAvatar = resolveBootstrapAvatar(postBootstrap?.authorPicture);
  const bootstrapLcpSources = useMemo(
    () => resolveBootstrapLcpSources(postBootstrap?.image),
    [postBootstrap?.image]
  );

  useEffect(() => {
    if (bootstrapLcpSources) {
      preloadFeedAttachmentLcpImage(
        bootstrapLcpSources.mobileSrc,
        bootstrapLcpSources.desktopSrc
      );
      return;
    }

    // Text-only posts: avatar is the likely LCP image candidate.
    if (bootstrapAvatar) {
      preloadFeedLcpImage(bootstrapAvatar);
    }
  }, [bootstrapAvatar, bootstrapLcpSources]);

  const bootstrapLcpPreload = bootstrapLcpSources
    ? resolveFeedLcpPreload(
        bootstrapLcpSources.mobileSrc,
        bootstrapLcpSources.desktopSrc
      )
    : null;

  const quietSkeleton = <PostDetailShimmer />;

  const coldShell = (
    <PostDetailShimmer
      avatar={bootstrapAvatar}
      content={postBootstrap?.content}
      displayName={postBootstrap?.authorName}
      imageSizes={bootstrapLcpPreload?.imagesizes}
      imageSrc={bootstrapLcpPreload?.href}
      imageSrcSet={bootstrapLcpPreload?.imagesrcset}
      username={postBootstrap?.authorUsername}
    />
  );

  return (
    <PageLayoutFeed
      description={shimmerDescription}
      hideAuthButtons
      sidebarCards={<SidebarPostAuthorCardSkeleton />}
      title={shimmerTitle}
    >
      {isQuotes ? (
        <>
          <MobileScrollLinkedPageHeader
            flatTop
            icon={<BackButton />}
            title={t("post.quotes.title")}
          />
          <Card className={POST_PAGE_CARD_CLASS}>{quietSkeleton}</Card>
        </>
      ) : (
        <>
          <MobileScrollLinkedPageHeader
            flatTop
            icon={<BackButton />}
            title={t("post.page.title")}
          />
          <div className="flex flex-col">
            <Card className={POST_PAGE_CARD_CLASS}>
              {cachedPost && !preferSkeleton ? (
                <FullPost post={cachedPost} />
              ) : postBootstrap ? (
                coldShell
              ) : (
                quietSkeleton
              )}
              {isSignedIn ? (
                <>
                  <div className="divider" />
                  <div
                    aria-hidden
                    className={cn(
                      "flex w-full items-center gap-x-2 py-3 md:gap-x-3",
                      FEED_POST_FRAME_PADDING_CLASS
                    )}
                  >
                    <Skeleton className="size-9 shrink-0 rounded-avatar md:size-11" />
                    <Skeleton className="h-4 w-36 rounded-full" />
                    <span className="flex-1" />
                    <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
                  </div>
                </>
              ) : null}
            </Card>
            {isSignedIn ? null : (
              <div
                aria-hidden
                className={cn(
                  "flex min-h-14 w-full items-center justify-between gap-3 bg-surface-raised py-3 md:border-border-subtle md:border-t",
                  FEED_POST_FRAME_PADDING_CLASS
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex w-9 shrink-0 justify-center md:w-11">
                    <Skeleton className="size-5 rounded" />
                  </span>
                  <Skeleton className="h-4 w-44 rounded-full" />
                </span>
                <Skeleton className="h-7 w-20 shrink-0 rounded-full" />
              </div>
            )}
            {/*
              Reserve the comment panel in the cold shell too: otherwise the
              page grows when the post resolves and then grows again when the
              comments mount, which reads as a second page load.
            */}
            <CommentFeedShimmer />
          </div>
        </>
      )}
    </PageLayoutFeed>
  );
};

export default PostPageShimmer;
