import { postStore } from "@/store/non-persisted/post/usePostStore";
import { accountStore } from "@/store/persisted/useAccountStore";

/** Oldest drafts go first, so abandoned replies cannot fill the storage. */
const MAX_STORED_DRAFTS = 30;
const STORAGE_PREFIX = "hey:saved-draft:";

interface StoredDraft {
  content: string;
  savedAt: number;
}

export const getComposerDraftKey = (options: {
  feed?: string;
  postId?: string;
}): string => {
  const scope = options.postId
    ? `comment:${options.postId}`
    : `compose:${options.feed ?? "root"}`;

  return `hey:composer-draft:${scope}`;
};

/**
 * A quote shares its in-memory key with a plain post, but not its saved draft:
 * quoting a post must neither show nor consume the draft of another one.
 */
export const getSavedDraftKey = (
  draftKey: string,
  quotedPostId?: string
): string => (quotedPostId ? `${draftKey}:quote:${quotedPostId}` : draftKey);

/** Per account, so a shared browser never shows one account's text to another. */
const storageKeyFor = (draftKey: string): string => {
  const address = accountStore.getState().currentAccount?.address ?? "guest";

  return `${STORAGE_PREFIX}${String(address).toLowerCase()}:${draftKey}`;
};

const parseDraft = (raw: string | null): StoredDraft | null => {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;

    return typeof parsed.content === "string"
      ? { content: parsed.content, savedAt: Number(parsed.savedAt) || 0 }
      : null;
  } catch {
    return null;
  }
};

const pruneOldDrafts = (): void => {
  const drafts: { key: string; savedAt: number }[] = [];

  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);

    if (key?.startsWith(STORAGE_PREFIX)) {
      drafts.push({
        key,
        savedAt: parseDraft(localStorage.getItem(key))?.savedAt ?? 0
      });
    }
  }

  drafts.sort((left, right) => right.savedAt - left.savedAt);

  for (const { key } of drafts.slice(MAX_STORED_DRAFTS)) {
    localStorage.removeItem(key);
  }
};

export const readComposerDraft = (draftKey: string): string => {
  try {
    return (
      parseDraft(localStorage.getItem(storageKeyFor(draftKey)))?.content ?? ""
    );
  } catch {
    return "";
  }
};

export const clearComposerDraft = (draftKey: string): void => {
  try {
    localStorage.removeItem(storageKeyFor(draftKey));
  } catch {
    //
  }
};

/** Returns false when the browser refused to store the text. */
export const writeComposerDraft = (
  draftKey: string,
  content: string
): boolean => {
  if (!content.trim()) {
    clearComposerDraft(draftKey);
    return true;
  }

  try {
    const draft: StoredDraft = { content, savedAt: Date.now() };
    localStorage.setItem(storageKeyFor(draftKey), JSON.stringify(draft));
    pruneOldDrafts();
    return true;
  } catch {
    return false;
  }
};

/** Removes the draft only while it still holds this text, not newer writing. */
export const clearComposerDraftIfUnchanged = (
  draftKey: string,
  content: string
): void => {
  if (readComposerDraft(draftKey).trim() === content.trim()) {
    clearComposerDraft(draftKey);
  }
};

/**
 * The saved-draft key of the open composer. Null until the composer has loaded
 * its draft, so closing it early cannot erase text it never showed.
 */
let activeSavedDraftKey: string | null = null;

export const setActiveSavedDraftKey = (draftKey: string | null): void => {
  activeSavedDraftKey = draftKey;
};

export const getActiveSavedDraftKey = (): string | null => activeSavedDraftKey;

export const persistComposerDraftFromStore = (draftKey: string): boolean => {
  if (!activeSavedDraftKey) {
    return true;
  }

  return writeComposerDraft(
    activeSavedDraftKey,
    postStore.getState().contentByComposerKey[draftKey] ?? ""
  );
};
