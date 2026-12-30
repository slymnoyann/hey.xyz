import { useMemo } from "react";
import getPostData from "@/helpers/getPostData";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { useLocale } from "@/hooks/useLocale";
import type { NotificationPostFragment } from "@/indexer/generated";

/**
 * A line of the reader's own post, enough to know which one was meant. In the
 * words they wrote: nobody needs their own post translated.
 */
const NotificationOwnPost = ({ post }: { post: NotificationPostFragment }) => {
  const { t } = useLocale();
  const content = getPostData(post.metadata)?.content ?? "";
  const line = useMemo(
    () => markdownToPlainText(content).replace(/@(?:lens|club)\//g, "@"),
    [content]
  );

  if (post.isDeleted) {
    return (
      <p className="mt-0.5 text-base text-text-tertiary">
        {t("notifications.postDeleted")}
      </p>
    );
  }

  return line ? (
    <p className="mt-0.5 truncate text-base text-text-secondary" title={line}>
      {line}
    </p>
  ) : null;
};

export default NotificationOwnPost;
