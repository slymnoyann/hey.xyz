import { type MouseEvent, memo, useId, useMemo } from "react";
import { Link } from "react-router";
import notificationComponentMap from "@/components/Notification/notificationComponentMap";
import { NotificationRowContext } from "@/components/Notification/notificationRowContext";
import {
  NOTIFICATION_ROW_BODY_CLASS,
  NOTIFICATION_ROW_CLASS,
  NOTIFICATION_ROW_INTERACTIVE_CLASS
} from "@/components/Notification/notificationSurface";
import cn from "@/helpers/cn";
import { resolveNotificationInteraction } from "@/helpers/resolveNotificationInteraction";
import type { AnyNotificationFragment } from "@/types/notifications";

interface NotificationListRowProps {
  id: string;
  isUnread: boolean;
  notification: AnyNotificationFragment;
  onOpen: (
    event: MouseEvent<HTMLElement>,
    notification: AnyNotificationFragment
  ) => void;
  onPointerDown: (href: string | null) => void;
  onPointerEnter: (href: string | null) => void;
  onPointerLeave: () => void;
}

const TARGET_CLASS = "absolute inset-0 cursor-pointer outline-none";

/**
 * A row is one link from edge to edge, laid under its words: it opens in a new
 * tab like any link, and the names, faces and buttons on it keep their own taps.
 */
const NotificationListRow = ({
  isUnread,
  notification,
  onOpen,
  onPointerDown,
  onPointerEnter,
  onPointerLeave
}: NotificationListRowProps) => {
  const sentenceId = useId();
  const Component =
    notificationComponentMap[
      notification.__typename as keyof typeof notificationComponentMap
    ];
  const interaction = resolveNotificationInteraction(notification);
  const href = interaction?.type === "navigate" ? interaction.href : null;

  const row = useMemo(() => ({ isUnread, sentenceId }), [isUnread, sentenceId]);

  if (!Component) {
    return null;
  }

  return (
    <li
      className={cn(
        NOTIFICATION_ROW_CLASS,
        interaction && NOTIFICATION_ROW_INTERACTIVE_CLASS
      )}
      data-notification-row=""
      onPointerDown={interaction ? () => onPointerDown(href) : undefined}
      onPointerEnter={interaction ? () => onPointerEnter(href) : undefined}
      onPointerLeave={interaction ? onPointerLeave : undefined}
    >
      {href ? (
        <Link
          aria-labelledby={sentenceId}
          className={TARGET_CLASS}
          data-row-target=""
          draggable={false}
          onClick={(event) => onOpen(event, notification)}
          to={href}
        />
      ) : interaction ? (
        <button
          aria-labelledby={sentenceId}
          className={TARGET_CLASS}
          data-row-target=""
          onClick={(event) => onOpen(event, notification)}
          type="button"
        />
      ) : null}
      <NotificationRowContext value={row}>
        <div className={NOTIFICATION_ROW_BODY_CLASS}>
          <Component notification={notification as never} />
        </div>
      </NotificationRowContext>
    </li>
  );
};

export default memo(NotificationListRow);
