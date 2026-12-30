import { useLayoutEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "react-router";
import MetaTags from "@/components/Common/MetaTags";
import DetailPostBody from "@/components/Post/DetailPostBody";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { SITE_URL } from "@/data/constants";
import { isPostFromBlockedApp } from "@/helpers/blockedPostApps";
import cn from "@/helpers/cn";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import { postEmbedResizeMessage } from "@/helpers/embedResize";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { formatLocaleDateTime } from "@/helpers/intl/formatLocaleDateTime";
import { isPostEmbeddable } from "@/helpers/isPostEmbeddable";
import { formatPostActionDisplayCountFull } from "@/helpers/postActionCountCap";
import { isRepost } from "@/helpers/postHelpers";
import { LocaleContext } from "@/hooks/localeContext";
import type { TranslationKey } from "@/i18n/createTranslator";
import { createTranslator } from "@/i18n/createTranslator";
import { usePostQuery } from "@/indexer/generated";

const EMBED_LOCALE = "en" as const;
const embedTranslator = createTranslator(EMBED_LOCALE);

const embedEnglishLocaleValue = {
  locale: EMBED_LOCALE,
  setLocale: () => undefined,
  t: embedTranslator
};

const embedCtaClassName = cn(
  "inline-flex min-h-9 items-center justify-center rounded-control border px-3 py-1 font-bold text-sm",
  "border-brand-600 bg-brand-600 text-white transition-colors duration-150 ease-standard hover:border-brand-700 hover:bg-brand-700"
);

const applyEmbedTheme = (theme: "light" | "dark"): void => {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme;
  root.lang = "en";
};

const getStatLabel = (
  count: number,
  singularKey: TranslationKey,
  pluralKey: TranslationKey
): string =>
  count === 1 ? embedTranslator(singularKey) : embedTranslator(pluralKey);

const PostEmbedPage = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);
  const theme = searchParams.get("theme") === "dark" ? "dark" : "light";
  const t = embedTranslator;

  const { data, error, loading } = usePostQuery({
    fetchPolicy: "cache-and-network",
    skip: !slug,
    variables: { request: { post: slug } }
  });

  const targetPost = useMemo(() => {
    const post = data?.post;
    if (!post) {
      return null;
    }
    return isRepost(post) ? post.repostOf : post;
  }, [data?.post]);

  const canEmbed = Boolean(
    targetPost &&
      isPostEmbeddable(targetPost) &&
      !isPostFromBlockedApp(data?.post, targetPost)
  );
  const postUrl = `${SITE_URL}/posts/${slug}`;
  const account = targetPost ? getAccount(targetPost.author) : null;
  const timestamp = targetPost?.timestamp
    ? new Date(targetPost.timestamp)
    : null;
  const absoluteTimestamp = timestamp
    ? formatLocaleDateTime(timestamp, "postTimestampTooltip", EMBED_LOCALE)
    : "";

  const stats = targetPost?.stats;
  const comments = stats?.comments ?? 0;
  const reposts = stats?.reposts ?? 0;
  const quotes = stats?.quotes ?? 0;
  const likes = stats?.upvotes ?? 0;
  const showStats = comments > 0 || reposts > 0 || quotes > 0 || likes > 0;

  useLayoutEffect(() => {
    applyEmbedTheme(theme);
  }, [theme]);

  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) {
      return;
    }

    const notifyResize = () => {
      postEmbedResizeMessage(node.getBoundingClientRect().height);
    };

    notifyResize();

    const observer = new ResizeObserver(notifyResize);
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [canEmbed, loading, showStats, slug, targetPost?.id]);

  return (
    <LocaleContext.Provider value={embedEnglishLocaleValue}>
      <div
        className="h-fit w-full self-start bg-surface-raised text-sm text-text-primary antialiased"
        ref={rootRef}
      >
        <MetaTags noFollow noIndex title="Hey Embed" />
        {loading && !targetPost ? (
          <div aria-busy="true" className="p-5">
            <div className="flex items-start gap-x-3">
              <Skeleton className="size-11 shrink-0 rounded-avatar" />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-28 rounded" />
                    <Skeleton className="h-3.5 w-20 rounded" />
                  </div>
                  <Skeleton className="size-6 shrink-0 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-full rounded" />
                  <Skeleton className="h-3.5 w-11/12 rounded" />
                  <Skeleton className="h-3.5 w-2/3 rounded" />
                </div>
                <Skeleton className="h-3 w-36 rounded" />
                <div className="divider" />
                <div className="flex items-center gap-6 pt-1">
                  <Skeleton className="h-3.5 w-16 rounded" />
                  <Skeleton className="h-3.5 w-16 rounded" />
                  <Skeleton className="h-3.5 w-14 rounded" />
                </div>
              </div>
            </div>
          </div>
        ) : null}
        {!loading && (error || !targetPost || !canEmbed) ? (
          <div className="flex flex-col items-center gap-3 p-5 text-center">
            <img
              alt="Hey"
              className="size-10"
              height={40}
              src="/logo.png"
              width={40}
            />
            <p className="max-w-sm text-text-secondary">
              {t("post.embed.unavailable")}
            </p>
            <a
              aria-label={t("post.embed.openOnHey")}
              className={embedCtaClassName}
              href={postUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t("post.embed.openOnHey")}
            </a>
          </div>
        ) : null}
        {targetPost && canEmbed && account ? (
          <a
            aria-label={t("post.openPost")}
            className="block text-inherit no-underline outline-none focus-visible:underline"
            href={postUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <article className="pointer-events-none p-5">
              <div className="flex items-start gap-x-3 overflow-visible">
                <AvatarImage
                  alt=""
                  className="size-11 rounded-avatar border border-border-default bg-surface-inset"
                  height={44}
                  loading="lazy"
                  src={getAvatar(targetPost.author)}
                  width={44}
                />
                <div className="w-[calc(100%-55px)] min-w-0 overflow-visible">
                  <header className="flex w-full min-w-0 items-start justify-between gap-x-4">
                    <div className="flex min-w-0 flex-1 items-center gap-x-1 overflow-hidden">
                      <span className="flex min-w-0 items-center gap-x-1 overflow-hidden">
                        <AccountNameWithPremiumBadge
                          address={targetPost.author.address}
                          className="min-w-0 max-w-full text-base"
                          name={account.name}
                          nameClassName="min-w-0 truncate"
                        />
                        <Slug
                          className="max-w-[9rem] shrink-0 truncate text-sm"
                          prefix="@"
                          slug={account.username}
                        />
                      </span>
                      {timestamp ? (
                        <span className="shrink-0 whitespace-nowrap text-text-secondary">
                          <span className="mx-1.5">·</span>
                          <span className="text-sm" title={absoluteTimestamp}>
                            {formatRelativeOrAbsolute(timestamp, EMBED_LOCALE)}
                          </span>
                        </span>
                      ) : null}
                    </div>
                    <img
                      alt=""
                      aria-hidden
                      className="size-6 shrink-0"
                      height={24}
                      src="/logo-nav.png"
                      width={24}
                    />
                  </header>

                  <ContentWarningGate post={targetPost}>
                    <DetailPostBody
                      contentClassName="full-page-post-markup"
                      disableTranslation
                      interactiveLinks={false}
                      post={targetPost}
                    />
                  </ContentWarningGate>

                  <div className="my-3 flex flex-wrap items-center text-sm text-text-secondary">
                    {timestamp
                      ? formatLocaleDateTime(
                          timestamp,
                          "fullPost",
                          EMBED_LOCALE
                        )
                      : null}
                    {targetPost.isEdited ? (
                      <span>{t("post.edited")}</span>
                    ) : null}
                    {targetPost.app?.metadata?.name
                      ? ` · ${targetPost.app.metadata.name}`
                      : null}
                  </div>

                  {showStats ? (
                    <>
                      <div className="divider" />
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-3 text-sm text-text-secondary">
                        {comments > 0 ? (
                          <span className="flex items-center gap-x-1">
                            <span className="font-bold text-text-primary">
                              {formatPostActionDisplayCountFull(comments)}
                            </span>
                            {getStatLabel(
                              comments,
                              "post.stats.comment",
                              "post.stats.commentsTitle"
                            )}
                          </span>
                        ) : null}
                        {reposts > 0 ? (
                          <span className="flex items-center gap-x-1">
                            <span className="font-bold text-text-primary">
                              {formatPostActionDisplayCountFull(reposts)}
                            </span>
                            {getStatLabel(
                              reposts,
                              "post.stats.repost",
                              "post.stats.repostsTitle"
                            )}
                          </span>
                        ) : null}
                        {quotes > 0 ? (
                          <span className="flex items-center gap-x-1">
                            <span className="font-bold text-text-primary">
                              {formatPostActionDisplayCountFull(quotes)}
                            </span>
                            {getStatLabel(
                              quotes,
                              "post.stats.quote",
                              "post.stats.quotesTitle"
                            )}
                          </span>
                        ) : null}
                        {likes > 0 ? (
                          <span className="flex items-center gap-x-1">
                            <span className="font-bold text-text-primary">
                              {formatPostActionDisplayCountFull(likes)}
                            </span>
                            {getStatLabel(
                              likes,
                              "post.stats.like",
                              "post.stats.likesTitle"
                            )}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </article>
          </a>
        ) : null}
      </div>
    </LocaleContext.Provider>
  );
};

export default PostEmbedPage;
