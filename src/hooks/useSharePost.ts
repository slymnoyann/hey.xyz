import { useMemo } from "react";
import {
  buildPostEmbedSnippet,
  buildPostSharePayload
} from "@/helpers/buildPostSharePayload";
import { isPostEmbeddable } from "@/helpers/isPostEmbeddable";
import useShareChannels from "@/hooks/useShareChannels";
import type { PostFragment } from "@/indexer/generated";

const useSharePost = (post: PostFragment) => {
  const payload = useMemo(() => buildPostSharePayload(post), [post]);
  const includeEmbed = useMemo(() => isPostEmbeddable(post), [post]);
  const embedSnippet = useMemo(
    () => (includeEmbed ? buildPostEmbedSnippet(post.slug) : ""),
    [includeEmbed, post.slug]
  );
  const share = useShareChannels(payload, { embedSnippet, target: "post" });

  return { ...share, payload };
};

export default useSharePost;
