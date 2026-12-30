import { lazy, memo, Suspense, useEffect, useState } from "react";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import PollCardSkeleton from "@/components/Post/Poll/PollCardSkeleton";
import type { PollCardPost } from "@/components/Post/Poll/pollCardShared";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const PollCard = lazy(() => import("./PollCard"));
const PollCardConnected = lazy(() => import("./PollCardConnected"));

const POLL_WEB3_IDLE_DELAY_MS = 5_500;

interface LazyPollCardProps {
  className?: string;
  post: PollCardPost;
}

const PollSkeleton = ({ className }: { className?: string }) => (
  <PollCardSkeleton className={className} />
);

const LazyPollCard = ({ className, post }: LazyPollCardProps) => {
  const { currentAccount } = useAccountStore();
  const isWeb3Ready = useWeb3Ready();
  /**
   * The vote a logged-in user chose while the web3 provider was still loading.
   * Cast it as soon as `PollCardConnected` (which owns the wagmi transaction)
   * mounts, instead of dropping the click.
   */
  const [pendingVote, setPendingVote] = useState<number[] | null>(null);

  useEffect(() => {
    if (!currentAccount) {
      return;
    }

    return scheduleIdle(
      () => {
        void preloadWeb3Provider();
      },
      {
        delayMs: POLL_WEB3_IDLE_DELAY_MS,
        timeoutMs: POLL_WEB3_IDLE_DELAY_MS + 2_500
      }
    );
  }, [currentAccount]);

  const handleDeferredVote = (optionIndices: number[]) => {
    setPendingVote(optionIndices);
    void preloadWeb3Provider();
  };

  const clearPendingVote = () => setPendingVote(null);

  if (!currentAccount) {
    return (
      <Suspense fallback={<PollSkeleton className={className} />}>
        <PollCard className={className} post={post} />
      </Suspense>
    );
  }

  if (!isWeb3Ready) {
    return (
      <div
        className={className}
        onPointerDown={() => {
          void preloadWeb3Provider();
        }}
      >
        <Suspense fallback={<PollSkeleton />}>
          <PollCard onVoteDeferred={handleDeferredVote} post={post} />
        </Suspense>
      </div>
    );
  }

  return (
    <Web3Gate fallback={<PollSkeleton className={className} />}>
      <Suspense fallback={<PollSkeleton className={className} />}>
        <PollCardConnected
          className={className}
          onPendingVoteCast={clearPendingVote}
          pendingVote={pendingVote}
          post={post}
        />
      </Suspense>
    </Web3Gate>
  );
};

export default memo(LazyPollCard);
