type PostReactionCountsFilterRevisionListener = () => void;

/**
 * Per-post revision of the reaction shadow and cached counts. It used to be a
 * single global counter, so every count write (a background verify, a toggle,
 * a settle) re-rendered the reaction controls of every mounted post: on a
 * phone scrolling Home that was a dozen extra renders per newly visible row.
 */
const revisionByPostId = new Map<string, number>();
const listenersByPostId = new Map<
  string,
  Set<PostReactionCountsFilterRevisionListener>
>();

export const bumpPostReactionCountsFilterRevision = (postId: string): void => {
  revisionByPostId.set(postId, (revisionByPostId.get(postId) ?? 0) + 1);

  const listeners = listenersByPostId.get(postId);

  if (!listeners) {
    return;
  }

  for (const listener of [...listeners]) {
    listener();
  }
};

export const getPostReactionCountsFilterRevision = (postId: string): number =>
  revisionByPostId.get(postId) ?? 0;

export const subscribePostReactionCountsFilterRevision = (
  postId: string,
  listener: PostReactionCountsFilterRevisionListener
): (() => void) => {
  let listeners = listenersByPostId.get(postId);

  if (!listeners) {
    listeners = new Set();
    listenersByPostId.set(postId, listeners);
  }

  listeners.add(listener);

  return () => {
    const current = listenersByPostId.get(postId);

    if (!current) {
      return;
    }

    current.delete(listener);

    if (current.size === 0) {
      listenersByPostId.delete(postId);
    }
  };
};
