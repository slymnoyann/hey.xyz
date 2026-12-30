import { createContext, useContext } from "react";

interface NotificationRowState {
  isUnread: boolean;
  /** The id of the row's sentence, which names the link that covers the row. */
  sentenceId?: string;
}

export const NotificationRowContext = createContext<NotificationRowState>({
  isUnread: false
});

export const useNotificationRow = (): NotificationRowState =>
  useContext(NotificationRowContext);
