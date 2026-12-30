import { ChatBubbleBottomCenterTextIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo } from "react";
import BackButton from "@/components/Shared/BackButton";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageBreadcrumbs, {
  type PageBreadcrumbItem
} from "@/components/Shared/PageBreadcrumbs";
import PostsLoading from "@/components/Shared/PostsLoading";
import Card from "@/components/Shared/UI/Card";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import {
  buildThreadVisibilityContext,
  filterVisibleThreadReferences
} from "@/helpers/filterVisibleThreadReferences";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import {
  type AnyPostFragment,
  PageSize,
  type PostFragment,
  type PostReferencesRequest,
  PostReferenceType,
  usePostReferencesQuery
} from "@/indexer/generated";
import { POST_PAGE_CARD_CLASS } from "./postPageLayout";
import SinglePost from "./SinglePost";

interface QuotesProps {
  breadcrumbItems?: PageBreadcrumbItem[];
  onTitleClick: () => void;
  post: PostFragment;
}

const Quotes = ({ breadcrumbItems = [], onTitleClick, post }: QuotesProps) => {
  const { t } = useLocale();

  const request: PostReferencesRequest = {
    pageSize: PageSize.Fifty,
    referencedPost: post.id,
    referenceTypes: [PostReferenceType.QuoteOf]
  };

  const { data, error, fetchMore, loading, refetch } = usePostReferencesQuery({
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    skip: !post.id,
    variables: { request }
  });

  const quoteRows = (data?.postReferences?.items ?? []) as AnyPostFragment[];
  const pageInfo = data?.postReferences?.pageInfo;
  const hasMore = pageInfo?.next;

  const threadVisibilityContext = useMemo(
    () => buildThreadVisibilityContext(post),
    [post]
  );

  const quotes = useMemo(
    () => filterVisibleThreadReferences(quoteRows, threadVisibilityContext),
    [quoteRows, threadVisibilityContext]
  );

  const handleEndReached = useCallback(async () => {
    if (!hasMore || !pageInfo?.next) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  useMainColumnScrollLock(Boolean(post.id), loading, {
    hasContent: quotes.length > 0
  });

  return (
    <>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={onTitleClick}
        title={t("post.quotes.title")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <Card className={POST_PAGE_CARD_CLASS}>
        <PageBreadcrumbs items={breadcrumbItems} />
        {error && quotes.length === 0 ? (
          <div className="p-5">
            <ErrorMessage
              error={error}
              onRetry={refetch}
              title={t("post.quotes.failedToLoad")}
            />
          </div>
        ) : loading && quotes.length === 0 ? (
          <PostsLoading hideCard />
        ) : quotes.length ? (
          <div className="virtual-divider-list-window">
            {quotes.map((quote, index) => (
              <SinglePost
                className={
                  !hasMore && index === quotes.length - 1
                    ? "border-b-0"
                    : undefined
                }
                key={quote.id}
                post={quote}
                showType={false}
              />
            ))}
            <ListLoadMoreFooter
              hasMore={Boolean(hasMore)}
              onLoadMore={handleEndReached}
            />
          </div>
        ) : (
          <EmptyState
            hideCard
            icon={<ChatBubbleBottomCenterTextIcon className="size-icon-3xl" />}
            message={t("post.quotes.empty")}
          />
        )}
      </Card>
    </>
  );
};

export default Quotes;
