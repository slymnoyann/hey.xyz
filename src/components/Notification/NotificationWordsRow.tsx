import { useRef } from "react";
import NotificationPicture from "@/components/Notification/NotificationPicture";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import PostTranslatedMarkup from "@/components/Post/PostTranslatedMarkup";
import getPostData from "@/helpers/getPostData";
import getNotificationPreviewMedia from "@/helpers/notifications/getNotificationPreviewMedia";
import { useLocale } from "@/hooks/useLocale";
import useRecordPostViewInViewport from "@/hooks/useRecordPostViewInViewport";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { NotificationPostFragment } from "@/indexer/generated";

interface NotificationWordsRowProps {
  /** What they did, as a whole sentence without its subject. */
  one: TranslationKey;
  /** What they wrote. */
  post: NotificationPostFragment;
  timestamp: string | null;
}

/**
 * Somebody wrote to the reader: a reply, a mention, a quote. Shown in full
 * enough to be read here, so seeing it counts as a view.
 */
const NotificationWordsRow = ({
  one,
  post,
  timestamp
}: NotificationWordsRowProps) => {
  const { t } = useLocale();
  const wordsRef = useRef<HTMLDivElement>(null);
  const accounts = [post.author];
  const content = getPostData(post.metadata)?.content ?? "";
  const hasMedia = Boolean(getNotificationPreviewMedia(post.metadata));
  const isShown = !post.isDeleted && Boolean(content || hasMedia);

  useRecordPostViewInViewport(wordsRef, post.id, post.author?.address, isShown);

  return (
    <NotificationRow
      accounts={accounts}
      aside={content && hasMedia ? <NotificationPicture post={post} /> : null}
      preview={
        post.isDeleted ? (
          <p className="mt-0.5 text-base text-text-tertiary">
            {t("notifications.postDeleted")}
          </p>
        ) : isShown ? (
          <div className="mt-0.5" ref={wordsRef}>
            {content ? (
              <PostTranslatedMarkup
                content={content}
                contentClassName="text-base text-text-primary [&_p]:inline"
                immediate
                interactiveLinks={false}
                lineClampClassName="descender-safe line-clamp-4"
                mentions={post.mentions}
                postId={post.id}
                translateControlVariant="notification"
              />
            ) : (
              // A picture is all they said.
              <NotificationPicture isAlone post={post} />
            )}
          </div>
        ) : null
      }
      timestamp={timestamp}
      title={<NotificationSentence accounts={accounts} one={one} />}
    />
  );
};

export default NotificationWordsRow;
