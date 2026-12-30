import { memo, type ReactNode } from "react";
import { NotificationAccountAvatar } from "@/components/Notification/Account";
import NotificationSign, {
  type NotificationKind
} from "@/components/Notification/NotificationSign";
import NotificationTimestamp from "@/components/Notification/NotificationTimestamp";
import { useNotificationRow } from "@/components/Notification/notificationRowContext";
import {
  NOTIFICATION_FACES_CLASS,
  NOTIFICATION_LEAD_CLASS,
  NOTIFICATION_ROW_FRAME_CLASS
} from "@/components/Notification/notificationSurface";
import cn from "@/helpers/cn";
import type { AccountLike } from "@/types/lensFragments";

/** As many as fit on the line are seen; the sentence has the number. */
const MAX_FACES = 10;

interface NotificationRowProps {
  /** Who did it, each once. */
  accounts?: readonly AccountLike[];
  /** Level with the faces: follow back. */
  action?: ReactNode;
  /** On the right: the picture of the post it is about. */
  aside?: ReactNode;
  /** Instead of faces: a community's logo, a token. */
  avatar?: ReactNode;
  /**
   * What was done. Without it the row is about what somebody wrote, and starts
   * with their face, like a post.
   */
  kind?: NotificationKind;
  /** Under the sentence: somebody's words, or a line of the reader's own post. */
  preview?: ReactNode;
  /** The sentence itself. */
  title: ReactNode;
  timestamp: string | null;
}

/**
 * One notification, on the feed's grid. What people did starts with its sign and
 * shows who they are over the sentence; what somebody wrote looks like their
 * post, because that is what it is.
 */
const NotificationRow = ({
  accounts = [],
  action,
  aside,
  avatar,
  kind,
  preview,
  timestamp,
  title
}: NotificationRowProps) => {
  const { isUnread, sentenceId } = useNotificationRow();
  const [author] = accounts;

  return (
    <div className={NOTIFICATION_ROW_FRAME_CLASS}>
      <div className={NOTIFICATION_LEAD_CLASS}>
        {kind ? (
          <NotificationSign kind={kind} />
        ) : author ? (
          <NotificationAccountAvatar account={author} size="post" />
        ) : null}
        {/* New since the last visit: in the gutter, level with what is beside it. */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -left-[0.6875rem] size-1.5 rounded-full bg-brand-500 transition-[opacity,transform] duration-200 ease-standard sm:-left-[0.8125rem]",
            kind ? "top-[0.8125rem]" : "top-[0.9375rem] md:top-[1.1875rem]",
            isUnread ? "scale-100 opacity-100" : "scale-0 opacity-0"
          )}
        />
      </div>
      <div className="min-w-0 flex-1">
        {kind ? (
          <div className="mb-2 flex h-8 items-center justify-between gap-3">
            <div className={NOTIFICATION_FACES_CLASS}>
              {avatar ??
                accounts
                  .slice(0, MAX_FACES)
                  .map((account) => (
                    <NotificationAccountAvatar
                      account={account}
                      key={account.address}
                      size="row"
                    />
                  ))}
            </div>
            {action}
          </div>
        ) : null}
        <p
          className={cn(
            "wrap-anywhere text-pretty text-base",
            // Over somebody's words it stands back, like a post's line of names.
            kind ? "text-text-primary" : "text-text-secondary"
          )}
          id={sentenceId}
        >
          {title}
          {timestamp ? <NotificationTimestamp timestamp={timestamp} /> : null}
        </p>
        {preview}
      </div>
      {aside ? <div className="shrink-0 empty:hidden">{aside}</div> : null}
    </div>
  );
};

export default memo(NotificationRow);
