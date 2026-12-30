import { useMemo } from "react";
import { Navigate, useParams } from "react-router";
import Posts from "@/components/Search/Posts";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import TokenizedStockSearchCard from "@/components/Shared/TokenizedStock/TokenizedStockSearchCard";
import { normalizeHashtagToken } from "@/helpers/extractHashtagsFromContent";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * One page per topic: `#eth` and `$ETH` are both stored as the tag `eth`, so
 * they share `/topic/eth` instead of two URLs with the same posts. The list is
 * open to guests (and so to search engines), unlike post search, and a tag
 * that names a tokenized stock also shows its card.
 */
const Topic = () => {
  const { t } = useLocale();
  const { tag: rawTag = "" } = useParams<{ tag: string }>();
  const tag = useMemo(() => normalizeHashtagToken(rawTag), [rawTag]);

  if (!tag) {
    return <Navigate replace to="/" />;
  }

  if (tag !== rawTag) {
    return <Navigate replace to={`/topic/${tag}`} />;
  }

  const title = formatTranslation(t("search.topicDocumentTitle"), { tag });
  const description = formatTranslation(t("search.topicDocumentDescription"), {
    tag
  });

  return (
    <PageLayoutFeed
      canonicalPath={`/topic/${tag}`}
      description={description}
      hideAuthButtons
      title={title}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        title={`#${tag}`}
        titleAs="h1"
      />
      <TokenizedStockSearchCard query={`$${tag}`} />
      {/* serverViewPage.inc.php (heySvTopic) draws the same box. */}
      <div className="overflow-hidden border-border-default bg-surface-raised md:mt-2 md:rounded-panel md:border">
        {/* The tag request answers in about a second; `#` keeps it a tag search. */}
        <Posts query={`#${tag}`} />
      </div>
    </PageLayoutFeed>
  );
};

export default Topic;
