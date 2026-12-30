import { useApolloClient } from "@apollo/client";
import { useCallback, useMemo } from "react";
import { Link } from "react-router";
import Slug from "@/components/Shared/Slug";
import {
  normalizeCashtagToken,
  normalizeHashtagToken
} from "@/helpers/extractHashtagsFromContent";
import { prefetchSearchPostsQuery } from "@/helpers/prefetchSearchPostsQuery";
import { onPressIntent } from "@/helpers/pressIntent";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { MarkupLinkProps } from "@/types/misc";

const Hashtag = ({ interactiveLinks = true, title }: MarkupLinkProps) => {
  const apolloClient = useApolloClient();

  const resolved = useMemo(() => {
    if (!title) {
      return null;
    }

    const isCashtag = title.startsWith("$");
    const tag = isCashtag
      ? normalizeCashtagToken(title)
      : normalizeHashtagToken(title);

    if (!tag) {
      return null;
    }

    const prefix = isCashtag ? "$" : "#";
    const displaySlug = isCashtag ? title.replace(/^\$+/, "") : tag;

    // `#eth` and `$ETH` are the same stored tag, so both open `/topic/eth`,
    // whose list is this `#` tag search (warmed here on hover).
    return { displaySlug, prefix, query: `#${tag}`, tag };
  }, [title]);

  const handlePrefetch = useCallback(() => {
    if (!resolved) {
      return;
    }

    prefetchSearchPostsQuery(apolloClient, resolved.query);
  }, [apolloClient, resolved]);

  if (!title) {
    return null;
  }

  if (!resolved) {
    return title;
  }

  if (!interactiveLinks) {
    return (
      <Slug
        prefix={resolved.prefix}
        slug={resolved.displaySlug}
        useBrandColor
      />
    );
  }

  return (
    <Link
      className="underline-offset-2 outline-hidden hover:underline focus-visible:underline"
      onClick={stopEventPropagation}
      onFocus={handlePrefetch}
      onMouseEnter={handlePrefetch}
      onPointerDown={(event) => onPressIntent(event, handlePrefetch)}
      to={`/topic/${resolved.tag}`}
    >
      <Slug
        prefix={resolved.prefix}
        slug={resolved.displaySlug}
        useBrandColor
      />
    </Link>
  );
};

export default Hashtag;
