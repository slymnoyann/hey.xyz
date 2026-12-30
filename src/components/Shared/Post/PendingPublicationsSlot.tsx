import { lazy, Suspense, useEffect, useMemo } from "react";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  type PendingPublication,
  type PendingPublicationScope,
  removePendingPublicationsByPostIds,
  selectPendingPublicationsForScope,
  usePendingPublications
} from "@/store/non-persisted/post/usePendingPublicationsStore";

const PendingPublicationRow = lazy(() =>
  optionalImport(() => import("@/components/Shared/Post/PendingPublicationRow"))
);

const NO_PENDING: PendingPublication[] = [];

/**
 * The viewer's own just-sent publications this feed should show at the top.
 * Entries the list already renders are dropped from the store here.
 */
export const usePendingPublicationsForFeed = (
  scope: PendingPublicationScope | undefined,
  listedPostIds: ReadonlySet<string>
): PendingPublication[] => {
  const { entries } = usePendingPublications();
  const visible = useMemo(
    () =>
      scope
        ? selectPendingPublicationsForScope(entries, scope, listedPostIds)
        : NO_PENDING,
    [entries, listedPostIds, scope]
  );
  const hasListedEntry = useMemo(
    () =>
      Boolean(scope) &&
      entries.some((entry) => entry.postId && listedPostIds.has(entry.postId)),
    [entries, listedPostIds, scope]
  );

  useEffect(() => {
    if (hasListedEntry) {
      removePendingPublicationsByPostIds(listedPostIds);
    }
  }, [hasListedEntry, listedPostIds]);

  return visible;
};

interface PendingPublicationsSlotProps {
  entries: readonly PendingPublication[];
  variant: "comment" | "feed";
}

/** Renders the pending rows; their chunk loads only when there is one. */
const PendingPublicationsSlot = ({
  entries,
  variant
}: PendingPublicationsSlotProps) => {
  if (entries.length === 0) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      {entries.map((entry) => (
        <PendingPublicationRow
          entry={entry}
          key={entry.localId}
          variant={variant}
        />
      ))}
    </Suspense>
  );
};

export default PendingPublicationsSlot;
