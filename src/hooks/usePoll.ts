import { useCallback, useEffect, useState } from "react";
import { type PollView, readPoll } from "@/helpers/pollOnChainReads";

interface UsePollInput {
  feed?: null | string;
  postId: string;
  voter?: null | string;
}

interface UsePollResult {
  hasError: boolean;
  isLoading: boolean;
  poll: PollView | null;
  refetchUntilVoted: () => Promise<PollView | null>;
  setPoll: (
    value: PollView | null | ((current: PollView | null) => PollView | null)
  ) => void;
}

const VOTE_CONFIRM_DELAYS_MS = [0, 400, 800, 1600, 2400];

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

const usePoll = ({ feed, postId, voter }: UsePollInput): UsePollResult => {
  const [poll, setPoll] = useState<PollView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const refetchUntilVoted = useCallback(async (): Promise<PollView | null> => {
    let latest: PollView | null = null;

    for (const delayMs of VOTE_CONFIRM_DELAYS_MS) {
      if (delayMs > 0) {
        await wait(delayMs);
      }

      latest = await readPoll({ feed, postId, voter });
      if (latest?.hasVoted) {
        setHasError(false);
        setPoll(latest);
        return latest;
      }
    }

    return null;
  }, [feed, postId, voter]);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    void readPoll({ feed, postId, voter }).then((nextPoll) => {
      if (cancelled) {
        return;
      }

      setHasError(!nextPoll);
      setPoll(nextPoll);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [feed, postId, voter]);

  return { hasError, isLoading, poll, refetchUntilVoted, setPoll };
};

export default usePoll;
