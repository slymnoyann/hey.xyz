import type { ApolloClient } from "@apollo/client";
import { toast } from "sonner";
import {
  clearComposerDraftIfUnchanged,
  getComposerDraftKey,
  getSavedDraftKey,
  writeComposerDraft
} from "@/helpers/composerDraftStorage";
import { reportPublishIndexTiming } from "@/helpers/publish/reportPublishIndexTiming";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import type { PostFragment, QuoteEmbedPostFragment } from "@/indexer/generated";
import { TransactionStatusDocument } from "@/indexer/generated";
import { newPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePollActionStore } from "@/store/non-persisted/post/usePollActionStore";
import {
  keepAttachmentPreviews,
  postAttachmentStore,
  releaseKeptAttachmentPreviews
} from "@/store/non-persisted/post/usePostAttachmentStore";
import { postStore } from "@/store/non-persisted/post/usePostStore";
import type { PollActionType } from "@/types/hey";
import type { NewAttachment } from "@/types/misc";

type ComposerQuotedPost = PostFragment | QuoteEmbedPostFragment;

const STORAGE_KEY = "hey:publish-recoveries:v1";

export interface PublishRecoverySnapshot {
  attachments: NewAttachment[];
  commentOn: PostFragment | null;
  content: string;
  destination?: string;
  draftKey: string;
  feed?: string;
  group?: string;
  pollAction: PollActionType | null;
  quotedPost: ComposerQuotedPost | null;
}

interface RecoveryRecord {
  hadAttachments: boolean;
  id: string;
  notified: boolean;
  snapshot: PublishRecoverySnapshot;
  startedAt: number;
  txHash: string | null;
}

interface PersistedRecovery {
  commentOn: PostFragment | null;
  content: string;
  destination?: string;
  draftKey: string;
  feed?: string;
  group?: string;
  hadAttachments: boolean;
  id: string;
  notified: boolean;
  pollAction: PollActionType | null;
  quotedPost: ComposerQuotedPost | null;
  startedAt: number;
  txHash: string | null;
}

const records = new Map<string, RecoveryRecord>();
const recoveryByVariables = new WeakMap<object, string>();

let nextId = 0;

const previewUris = (snapshot: PublishRecoverySnapshot): string[] =>
  snapshot.attachments.map((attachment) => attachment.previewUri);

const isUseful = (snapshot: PublishRecoverySnapshot): boolean =>
  snapshot.content.trim().length > 0 ||
  snapshot.attachments.length > 0 ||
  snapshot.commentOn !== null ||
  snapshot.quotedPost !== null ||
  snapshot.pollAction !== null;

const savedKey = (snapshot: PublishRecoverySnapshot): string =>
  getSavedDraftKey(snapshot.draftKey, snapshot.quotedPost?.id);

const persistRecords = (): void => {
  const slim: PersistedRecovery[] = [...records.values()].map((record) => ({
    commentOn: record.snapshot.commentOn,
    content: record.snapshot.content,
    destination: record.snapshot.destination,
    draftKey: record.snapshot.draftKey,
    feed: record.snapshot.feed,
    group: record.snapshot.group,
    hadAttachments: record.hadAttachments,
    id: record.id,
    notified: record.notified,
    pollAction: record.snapshot.pollAction,
    quotedPost: record.snapshot.quotedPost,
    startedAt: record.startedAt,
    txHash: record.txHash
  }));

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
  } catch {
    //
  }
};

const hydrateRecords = (): void => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as PersistedRecovery[];

    if (!Array.isArray(parsed)) {
      return;
    }

    for (const entry of parsed) {
      if (!entry?.id || records.has(entry.id)) {
        continue;
      }

      records.set(entry.id, {
        hadAttachments: entry.hadAttachments,
        id: entry.id,
        notified: entry.notified,
        snapshot: {
          attachments: [],
          commentOn: entry.commentOn,
          content: entry.content,
          destination: entry.destination,
          draftKey: entry.draftKey,
          feed: entry.feed,
          group: entry.group,
          pollAction: entry.pollAction,
          quotedPost: entry.quotedPost
        },
        startedAt: entry.startedAt,
        txHash: entry.txHash
      });
    }
  } catch {
    //
  }
};

hydrateRecords();

const createId = (): string => {
  nextId += 1;

  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `publish-recovery-${nextId}`;
};

/** One snapshot per publish attempt. A later publish does not replace it. */
export const holdPublishRecovery = (
  snapshot: PublishRecoverySnapshot
): string | null => {
  if (!isUseful(snapshot)) {
    return null;
  }

  const record: RecoveryRecord = {
    hadAttachments: snapshot.attachments.length > 0,
    id: createId(),
    notified: false,
    snapshot: {
      ...snapshot,
      attachments: [...snapshot.attachments],
      pollAction: snapshot.pollAction
        ? {
            ...snapshot.pollAction,
            options: [...snapshot.pollAction.options]
          }
        : null
    },
    startedAt: Date.now(),
    txHash: null
  };

  records.set(record.id, record);
  keepAttachmentPreviews(previewUris(record.snapshot));
  persistRecords();
  return record.id;
};

export const rememberRecoveryForVariables = (
  variables: object,
  recoveryId: string
): void => {
  recoveryByVariables.set(variables, recoveryId);
};

export const recoveryIdForVariables = (
  variables: object | null | undefined
): string | undefined =>
  variables ? recoveryByVariables.get(variables) : undefined;

export const bindPublishRecovery = (
  recoveryId: string,
  txHash: string
): void => {
  const record = records.get(recoveryId);

  if (!record) {
    return;
  }

  record.txHash = txHash;
  persistRecords();
};

export const getPublishRecoveryByTx = (
  txHash: string
): (RecoveryRecord & { needsReplacementMedia: boolean }) | null => {
  const record = [...records.values()].find(
    (candidate) => candidate.txHash?.toLowerCase() === txHash.toLowerCase()
  );

  if (!record) {
    return null;
  }

  return {
    ...record,
    needsReplacementMedia:
      record.hadAttachments && record.snapshot.attachments.length === 0
  };
};

export const hasPublishRecovery = (recoveryId?: string | null): boolean => {
  if (recoveryId) {
    return records.has(recoveryId);
  }

  return records.size > 0;
};

const releaseRecord = (record: RecoveryRecord, revokeBlobs: boolean): void => {
  if (revokeBlobs) {
    releaseKeptAttachmentPreviews(previewUris(record.snapshot));
  }

  records.delete(record.id);
  persistRecords();
};

/** Indexed or discarded. Revokes blob URLs that are not on the open composer. */
export const dropPublishRecovery = (recoveryId: string): void => {
  const record = records.get(recoveryId);

  if (!record) {
    return;
  }

  releaseRecord(record, true);

  clearComposerDraftIfUnchanged(
    savedKey(record.snapshot),
    record.snapshot.content
  );
};

export const dropPublishRecoveryByTx = (txHash: string): void => {
  const record = [...records.values()].find(
    (candidate) => candidate.txHash?.toLowerCase() === txHash.toLowerCase()
  );

  if (record) {
    dropPublishRecovery(record.id);
  }
};

const composerBlocksRestore = (snapshot: PublishRecoverySnapshot): boolean => {
  const modal = newPostModalStore.getState();

  if (!modal.show) {
    return false;
  }

  const activeKey = getComposerDraftKey({
    feed: modal.modalFeed,
    postId: modal.commentOn?.id
  });
  const content = (
    postStore.getState().contentByComposerKey[activeKey] ?? ""
  ).trim();
  const attachmentCount = postAttachmentStore.getState().attachments.length;
  const hasQuote = Boolean(postStore.getState().quotedPost);

  if (!content && attachmentCount === 0 && !hasQuote) {
    return false;
  }

  if (activeKey === snapshot.draftKey && content === snapshot.content.trim()) {
    return false;
  }

  return true;
};

const stageSnapshot = (record: RecoveryRecord): void => {
  const { snapshot } = record;
  postStore.getState().setPostContent(snapshot.content, snapshot.draftKey);
  postStore.getState().setQuotedPost(snapshot.quotedPost ?? undefined);
  postAttachmentStore.getState().setAttachments(snapshot.attachments);
  writeComposerDraft(savedKey(snapshot), snapshot.content);

  if (snapshot.pollAction) {
    usePollActionStore.getState().setPollAction(snapshot.pollAction);
  }

  // The composer now owns any blob URLs, so stop protecting them.
  releaseKeptAttachmentPreviews(previewUris(snapshot));
};

export type OpenPublishRecoveryResult = "busy" | "missing" | "opened";

/** Restore one publish. Refuses while another composer draft is on screen. */
export const openPublishRecovery = (
  recoveryId: string
): OpenPublishRecoveryResult => {
  const record = records.get(recoveryId);

  if (!record) {
    return "missing";
  }

  if (composerBlocksRestore(record.snapshot)) {
    return "busy";
  }

  stageSnapshot(record);
  records.delete(record.id);
  persistRecords();

  if (record.snapshot.commentOn) {
    newPostModalStore.getState().openCommentModal(record.snapshot.commentOn);
    return "opened";
  }

  newPostModalStore.getState().openComposeModal({
    destination: record.snapshot.destination,
    feed: record.snapshot.feed,
    group: record.snapshot.group
  });
  return "opened";
};

export const markPublishRecoveryNotified = (recoveryId: string): void => {
  const record = records.get(recoveryId);

  if (!record || record.notified) {
    return;
  }

  record.notified = true;
  persistRecords();
};

export const showPublishRecoveryFailedToast = (recoveryId: string): void => {
  const record = records.get(recoveryId);

  if (!record || record.notified) {
    return;
  }

  record.notified = true;
  persistRecords();

  const t = getStoredTranslator();
  const mediaMissing =
    record.hadAttachments && record.snapshot.attachments.length === 0;

  toast.error(t("post.publish.indexingFailed"), {
    action: {
      label: t("post.publish.openDraft"),
      onClick: () => {
        const result = openPublishRecovery(recoveryId);

        if (result === "busy") {
          toast(t("post.publish.draftBusy"), { duration: 5000 });
        }
      }
    },
    description: mediaMissing ? t("post.publish.mediaMissing") : undefined,
    duration: 12000,
    id: `hey-publish-recovery-${recoveryId}`
  });
};

export const notifyPublishRecoveryFailedByTx = (txHash: string): void => {
  const record = getPublishRecoveryByTx(txHash);

  if (record) {
    showPublishRecoveryFailedToast(record.id);
  }
};

const readTransactionOutcome = async (
  apolloClient: ApolloClient<unknown>,
  txHash: string
): Promise<"failed" | "finished" | "pending"> => {
  try {
    const { data } = await apolloClient.query({
      fetchPolicy: "network-only",
      query: TransactionStatusDocument,
      variables: { request: { txHash } }
    });
    const status = data?.transactionStatus;

    if (status?.__typename === "FailedTransactionStatus") {
      return "failed";
    }

    if (status?.__typename === "FinishedTransactionStatus") {
      return "finished";
    }

    return "pending";
  } catch {
    return "pending";
  }
};

/** After a reload the in-memory poll is gone. The tx status is the remaining signal. */
export const reconcilePersistedPublishRecoveries = async (
  apolloClient: ApolloClient<unknown>
): Promise<void> => {
  const pending = [...records.values()].filter((record) => record.txHash);

  for (const record of pending) {
    const txHash = record.txHash;

    if (!txHash) {
      continue;
    }

    const outcome = await readTransactionOutcome(apolloClient, txHash);
    const elapsedMs = Date.now() - record.startedAt;

    if (outcome === "failed") {
      reportPublishIndexTiming({
        elapsedMs,
        hadReceiptPostId: true,
        outcome: "failed"
      });
      showPublishRecoveryFailedToast(record.id);
      continue;
    }

    if (outcome === "finished") {
      reportPublishIndexTiming({
        elapsedMs,
        hadReceiptPostId: true,
        outcome: "indexed_late"
      });
      dropPublishRecovery(record.id);
    }
  }
};
