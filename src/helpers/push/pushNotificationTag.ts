/**
 * One post, one OS notification. A reply that tags you arrives as both a
 * comment and a mention push, a tagged quote as a quote and a mention; they
 * share one tag so the second replaces the first instead of stacking, and a
 * mention never replaces the comment it belongs to. Mirrored in
 * `public/firebase-messaging-sw.js`, which cannot import app code.
 */
const POST_PUSH_PRIORITY: Record<string, number> = {
  comment: 3,
  mention: 1,
  quote: 2
};

const normalizePushKind = (kind: string | undefined): string =>
  (kind ?? "")
    .trim()
    .toLowerCase()
    .replace(/notification$/, "");

/** The kind of a push that warns a borrower, sent by `dispatchStockLoanAlerts`. */
const LOAN_ALERT_KIND = "stockloan";
const LOAN_ALERT_TAG = "stock-loan";

/**
 * A newer loan alert takes the older one's place, and unlike a comment that
 * replaces a mention it has to be heard doing so: it means things got worse.
 */
export const isLoanAlertPush = (kind: string | undefined): boolean =>
  normalizePushKind(kind) === LOAN_ALERT_KIND;

export const postPushPriority = (kind: string | undefined): number =>
  POST_PUSH_PRIORITY[normalizePushKind(kind)] ?? 0;

export const resolvePushNotificationTag = (data: {
  kind?: string;
  notificationStableID?: string;
  notification_stable_id?: string;
  postId?: string;
  post_id?: string;
}): string | undefined => {
  if (isLoanAlertPush(data.kind)) {
    return LOAN_ALERT_TAG;
  }

  const postId = data.postId?.trim() || data.post_id?.trim();

  if (postPushPriority(data.kind) > 0 && postId) {
    return `post:${postId}`;
  }

  return (
    data.notificationStableID?.trim() ||
    data.notification_stable_id?.trim() ||
    undefined
  );
};

/** True when a notification already shown under `tag` is more specific. */
export const isPushOutranked = (
  kind: string | undefined,
  shownKinds: readonly (string | undefined)[]
): boolean => {
  const priority = postPushPriority(kind);

  return (
    priority > 0 &&
    shownKinds.some((shownKind) => postPushPriority(shownKind) > priority)
  );
};
