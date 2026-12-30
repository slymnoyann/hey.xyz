import { toast } from "sonner";
import {
  fetchLensIndexerLagMs,
  isLensIndexerLagging
} from "@/helpers/publish/lensIndexerLag";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import {
  type PublishSuccessKind,
  showPublishSuccessBanner
} from "@/store/non-persisted/post/usePublishSuccessBannerStore";

export const PUBLISH_INFLIGHT_TOAST_ID = "hey-publish-inflight";
const PUBLISH_SESSION_REMINDER_TOAST_ID =
  "pending-network-fee-session-reminder";

type PublishToastOutcome = "success" | "fee_pending";

interface CompletePublishToastOptions {
  kind?: PublishSuccessKind;
  postSlug?: string | null;
}

const getPublishToastId = (postId: string) => `hey-publish-${postId}`;

export { getPublishToastId };

export const beginPublishSubmitting = (_submittingMessage?: string): string => {
  dismissSessionReminderToast();
  return PUBLISH_INFLIGHT_TOAST_ID;
};

export const attachPublishPostId = (
  postId: string,
  _loadingMessage?: string
): string => {
  toast.dismiss(PUBLISH_INFLIGHT_TOAST_ID);
  return getPublishToastId(postId);
};

const dismissSessionReminderToast = (): void => {
  toast.dismiss(PUBLISH_SESSION_REMINDER_TOAST_ID);
};

export const completePublishToast = (
  toastId: string | number,
  outcome: PublishToastOutcome,
  options: CompletePublishToastOptions = {}
): void => {
  if (outcome === "fee_pending") {
    return;
  }
  dismissSessionReminderToast();
  toast.dismiss(toastId);

  if (!options.kind) {
    return;
  }

  showPublishSuccessBanner({
    kind: options.kind,
    slug: options.postSlug
  });
};

export const dismissPublishToast = (toastId: string | number): void => {
  toast.dismiss(toastId);
};

/**
 * Kept as a call site marker for "this publish is settled"; nothing counts
 * in-flight publishes any more (the counter was never read).
 */
export const settlePublishInflight = (): void => {};

export const PUBLISH_DELAY_NOTICE_TOAST_ID = "hey-publish-delay-notice";

export const showPublishConfirmedToast = (
  toastId: string | number,
  message: string
): void => {
  dismissSessionReminderToast();
  toast.success(message, {
    duration: 5000,
    id: toastId
  });
};

export const showPublishDelayNotice = (
  message: string,
  duration = 5000
): void => {
  toast(message, {
    duration,
    id: PUBLISH_DELAY_NOTICE_TOAST_ID
  });
};

/** Long enough to read the indexer-delay explanation. */
const INDEXER_DELAY_NOTICE_MS = 10_000;

/**
 * The "still showing up" notice, or — when the Lens indexer is stalled — the
 * reason the post is not in the feed yet (it is on-chain; it appears once the
 * indexer catches up), so the reader is not left waiting for a timeout.
 */
export const showPublishDelayNoticeForIndexer = (
  t: (key: TranslationKey) => string
): void => {
  void fetchLensIndexerLagMs().then((lagMs) => {
    if (lagMs !== null && isLensIndexerLagging(lagMs)) {
      // `t` only looks the message up; values are filled in separately.
      showPublishDelayNotice(
        formatTranslation(t("post.publish.indexerDelayed"), {
          minutes: Math.round(lagMs / 60_000)
        }),
        INDEXER_DELAY_NOTICE_MS
      );
      return;
    }

    showPublishDelayNotice(t("post.publish.stillIndexing"));
  });
};

export const dismissPublishDelayNotice = (): void => {
  toast.dismiss(PUBLISH_DELAY_NOTICE_TOAST_ID);
};

export const failPublishToast = (
  toastId: string | number,
  messageKey: TranslationKey = "post.publish.indexingFailed",
  options: {
    actionLabel?: string;
    description?: string;
    onAction?: () => void;
    settleInflight?: boolean;
  } = {}
): void => {
  dismissSessionReminderToast();
  dismissPublishDelayNotice();

  const t = getStoredTranslator();
  toast.error(t(messageKey), {
    action:
      options.actionLabel && options.onAction
        ? { label: options.actionLabel, onClick: options.onAction }
        : undefined,
    description: options.description,
    duration: options.onAction ? 12000 : 8000,
    id: toastId
  });
};
