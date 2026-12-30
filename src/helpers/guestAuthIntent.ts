/**
 * What a visitor was trying to do when the sign-in wall appeared.
 *
 * A bare "Log in" dialog says nothing: the reader tapped a heart, and the modal
 * that answered could have been opened by anything. The intent carries the
 * action and the thing it was aimed at, so the dialog can say what will happen
 * after sign-in and show the post or profile it is about.
 */
export type GuestAuthActionKind =
  | "bookmark"
  | "comment"
  | "follow"
  | "join"
  | "like"
  | "post"
  | "quote"
  | "repost"
  | "tip";

export interface GuestAuthIntent {
  action: GuestAuthActionKind;
  groupAddress?: string;
  postSlug?: string;
  /** Handle of the profile a follow is aimed at, without the `@`. */
  accountName?: string;
  /** What the action was aimed at, shown as one small row under the title. */
  preview?: GuestAuthPreview;
  /** Address of the profile the visitor tried to follow. */
  accountAddress?: string;
  /** Id of the post the visitor tried to act on. */
  postId?: string;
}

export interface GuestAuthPreview {
  /** Post body or profile bio, trimmed to a single line. */
  text: string;
  avatar?: string;
  /** Profile name, when the preview is a person rather than a post. */
  name?: string;
}

/**
 * Actions worth replaying after sign-in. Signing in reloads the page, so the
 * intent has to outlive the document: it is kept in sessionStorage and claimed
 * by the component that owns the action, which then runs it once.
 */
type ReplayableGuestAction = "follow" | "like";

interface PendingGuestAction {
  accountAddress?: string;
  action: ReplayableGuestAction;
  postId?: string;
}

const PENDING_GUEST_ACTION_KEY = "hey:pending-guest-action";

const isReplayable = (
  action: GuestAuthActionKind
): action is ReplayableGuestAction => action === "like" || action === "follow";

const readPending = (): PendingGuestAction | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_GUEST_ACTION_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as PendingGuestAction;

    return parsed?.action ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Records the action so it can be completed once the visitor is signed in.
 *
 * Only a like or a follow is recorded: those two finish without asking the
 * reader for more text, so finishing them is what makes the sign-in feel like
 * it kept the promise the dialog made.
 */
export const rememberGuestAction = (intent: GuestAuthIntent): void => {
  if (!isReplayable(intent.action)) {
    return;
  }

  const pending: PendingGuestAction = { action: intent.action };

  if (intent.postId) {
    pending.postId = intent.postId;
  }

  if (intent.accountAddress) {
    pending.accountAddress = intent.accountAddress;
  }

  try {
    sessionStorage.setItem(PENDING_GUEST_ACTION_KEY, JSON.stringify(pending));
  } catch {
    // Storage can be unavailable (private mode, quota). The sign-in still
    // works; only the automatic completion is lost.
  }
};

export const forgetGuestAction = (): void => {
  try {
    sessionStorage.removeItem(PENDING_GUEST_ACTION_KEY);
  } catch {
    //
  }
};

/**
 * True exactly once for the component that owns the pending action.
 *
 * Every post on the page asks, and the first one whose id matches consumes the
 * record, so a feed with two copies of the same post cannot like it twice.
 */
export const claimGuestAction = (
  action: ReplayableGuestAction,
  target: string | undefined
): boolean => {
  const pending = readPending();

  if (!pending || pending.action !== action) {
    return false;
  }

  const matches =
    action === "like"
      ? Boolean(target) && pending.postId === target
      : Boolean(target) && pending.accountAddress === target;

  if (!matches) {
    return false;
  }

  forgetGuestAction();

  return true;
};

/** Never replay a membership, tip, or post. Only resume at the object. */
export const guestReturnPath = (
  intent: GuestAuthIntent | null
): string | null => {
  if (!intent) return null;
  if (
    intent.action === "join" &&
    intent.groupAddress &&
    /^0x[0-9a-f]{40}$/i.test(intent.groupAddress)
  )
    return `/g/${intent.groupAddress}`;
  const target = intent.postSlug || intent.postId;
  if (
    ["comment", "quote", "tip", "repost"].includes(intent.action) &&
    target &&
    /^[a-zA-Z0-9_-]+$/.test(target)
  )
    return `/posts/${target}${intent.action === "comment" ? "#comment" : ""}`;
  return null;
};
