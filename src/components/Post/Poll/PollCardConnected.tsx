import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import PollCard from "@/components/Post/Poll/PollCard";
import type { PollCardPost } from "@/components/Post/Poll/pollCardShared";
import { getPollVoteErrorKind } from "@/helpers/pollOnChainReads";
import useExecutePollVote from "@/hooks/useExecutePollVote";
import { useLocale } from "@/hooks/useLocale";

interface PollCardConnectedProps {
  className?: string;
  /** Called once the deferred vote has been handed off, so it is not re-cast. */
  onPendingVoteCast?: () => void;
  /** A vote queued while the web3 provider was still mounting. */
  pendingVote?: number[] | null;
  post: PollCardPost;
}

const PollCardConnected = ({
  className,
  onPendingVoteCast,
  pendingVote,
  post
}: PollCardConnectedProps) => {
  const { t } = useLocale();
  const [isVoting, setIsVoting] = useState(false);
  /** Prevents a dev double-effect (or a re-render) from casting the vote twice. */
  const didCastPendingVote = useRef(false);

  const handleVoteError = useCallback(
    (error: unknown) => {
      const kind = getPollVoteErrorKind(error);
      if (kind === "alreadyVoted") {
        toast.error(t("post.poll.alreadyVoted"));
        return;
      }

      if (kind === "expired") {
        toast.error(t("post.poll.expired"));
        return;
      }

      if (kind === "insufficientGas") {
        toast.error(t("post.poll.insufficientGas"));
        return;
      }

      toast.error(t("post.poll.voteFailed"));
    },
    [t]
  );

  const executePollVote = useExecutePollVote({ onError: handleVoteError });

  const handleVote = useCallback(
    async (optionIndices: number[]) => {
      setIsVoting(true);
      try {
        await executePollVote({ optionIndices, post });
      } finally {
        setIsVoting(false);
      }
    },
    [executePollVote, post]
  );

  useEffect(() => {
    if (
      didCastPendingVote.current ||
      !pendingVote ||
      pendingVote.length === 0
    ) {
      return;
    }

    didCastPendingVote.current = true;
    onPendingVoteCast?.();
    // The failure toast is already handled by `handleVoteError`; swallow the
    // rejection so a rejected wallet signature cannot surface as an unhandled
    // promise rejection.
    void handleVote(pendingVote).catch(() => {});
  }, [handleVote, onPendingVoteCast, pendingVote]);

  return (
    <PollCard
      className={className}
      isVoting={isVoting}
      onVote={handleVote}
      post={post}
    />
  );
};

export default PollCardConnected;
