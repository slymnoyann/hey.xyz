import { lazy, Suspense, useCallback, useState } from "react";
import PollCardSkeleton from "@/components/Post/Poll/PollCardSkeleton";
import PollCardView from "@/components/Post/Poll/PollCardView";
import type { PollCardPost } from "@/components/Post/Poll/pollCardShared";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import type { PollView } from "@/helpers/pollOnChainReads";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePoll from "@/hooks/usePoll";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const PollVoters = lazy(() =>
  optionalImport(() => import("@/components/Post/Poll/PollVoters"))
);

interface PollCardProps {
  className?: string;
  isVoting?: boolean;
  onVote?: (optionIndices: number[]) => Promise<void>;
  /**
   * Called instead of `onVote` when the card is rendered read-only while the
   * web3 provider is still mounting. The caller remembers the indices and casts
   * the vote once wagmi is ready, so a logged-in user's first click is never
   * silently swallowed.
   */
  onVoteDeferred?: (optionIndices: number[]) => void;
  post: PollCardPost;
}

const applyOptimisticVote = (
  poll: PollView,
  optionIndices: number[]
): PollView => {
  const selected = new Set(optionIndices);
  const options = poll.options.map((option, index) => {
    if (!selected.has(index) || option.myVote) {
      return option;
    }

    return {
      ...option,
      myVote: true,
      voteCount: option.voteCount + 1
    };
  });
  const totalVotes = options.reduce((sum, option) => sum + option.voteCount, 0);

  return {
    ...poll,
    hasVoted: true,
    options: options.map((option) => ({
      ...option,
      votePercentage:
        totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0
    })),
    totalVotes
  };
};

const PollCard = ({
  className = "",
  isVoting = false,
  onVote,
  onVoteDeferred,
  post
}: PollCardProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { hasError, isLoading, poll, refetchUntilVoted, setPoll } = usePoll({
    feed: post.feed?.address,
    postId: post.id,
    voter: currentAccount?.address
  });
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [showVotersModal, setShowVotersModal] = useState(false);

  const commitVote = useCallback(
    async (optionIndices: number[]) => {
      if (!currentAccount) {
        setShowAuthModal(true, "login");
        return;
      }

      if (!poll || optionIndices.length === 0) {
        return;
      }

      if (!onVote) {
        onVoteDeferred?.(optionIndices);
        return;
      }

      hapticSelection();
      const previous = poll;
      setPoll(applyOptimisticVote(poll, optionIndices));
      try {
        await onVote(optionIndices);
        await refetchUntilVoted();
      } catch {
        setPoll(previous);
      }
    },
    [
      currentAccount,
      onVote,
      onVoteDeferred,
      poll,
      refetchUntilVoted,
      setPoll,
      setShowAuthModal
    ]
  );

  const handleToggleOption = useCallback(
    (index: number) => {
      if (!currentAccount) {
        setShowAuthModal(true, "login");
        return;
      }

      if (!poll?.isActive || poll.hasVoted || isVoting) {
        return;
      }

      if (poll.allowMultipleAnswers) {
        setSelectedIndices((current) =>
          current.includes(index)
            ? current.filter((value) => value !== index)
            : [...current, index]
        );
        return;
      }

      void commitVote([index]);
    },
    [commitVote, currentAccount, isVoting, poll, setShowAuthModal]
  );

  const handleOpenVoters = useCallback(() => {
    hapticSelection();
    setShowVotersModal(true);
  }, []);

  const handleCloseVoters = useCallback(() => {
    setShowVotersModal(false);
  }, []);

  const handleVote = useCallback(() => {
    void commitVote(selectedIndices);
  }, [commitVote, selectedIndices]);

  if (isLoading) {
    return <PollCardSkeleton className={className} />;
  }

  if (hasError || !poll || poll.options.length === 0) {
    return (
      <p
        className={cn(
          SURFACE_WELL_CLASS,
          "px-3.5 py-2.5 text-sm text-text-secondary",
          className
        )}
      >
        {t("post.poll.failedToLoad")}
      </p>
    );
  }

  return (
    <>
      <PollCardView
        className={className}
        isVoting={isVoting}
        onOpenVoters={handleOpenVoters}
        onToggleOption={handleToggleOption}
        onVote={handleVote}
        poll={poll}
        selectedIndices={
          poll.hasVoted
            ? poll.options.flatMap((option, index) =>
                option.myVote ? [index] : []
              )
            : selectedIndices
        }
        showResults
      />
      <DialogPresence>
        {showVotersModal ? (
          <Modal
            onClose={handleCloseVoters}
            show
            title={t("post.poll.votersTitle")}
          >
            <Suspense fallback={null}>
              <PollVoters postId={post.id} />
            </Suspense>
          </Modal>
        ) : null}
      </DialogPresence>
    </>
  );
};

export default PollCard;
