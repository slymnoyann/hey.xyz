import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  clearMutedWordsSnapshot,
  setMutedWordsSnapshot
} from "@/helpers/mutedWords/mutedWordsSnapshot";
import type { MutedWord } from "@/helpers/mutedWords/types";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  type AddMutedWordInput,
  addMutedWord,
  fetchMutedWords,
  MUTED_WORDS_QUERY_KEY,
  removeMutedWord,
  updateMutedWordExpiry
} from "@/helpers/supabase/mutedWords";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const syncSnapshot = (
  address: string | null,
  words: readonly MutedWord[] | undefined
): void => {
  if (!address) {
    clearMutedWordsSnapshot();
    return;
  }

  if (words) {
    setMutedWordsSnapshot(address, words);
  }
};

export const useHydrateMutedWords = (): void => {
  const { currentAccount } = useAccountStore();
  const address = currentAccount?.address?.toLowerCase() ?? null;
  const [canRunQuery, setCanRunQuery] = useState(false);

  useEffect(() => {
    setCanRunQuery(false);

    if (!address) {
      clearMutedWordsSnapshot();
      return;
    }

    return scheduleIdle(
      () => {
        setCanRunQuery(true);
      },
      { timeoutMs: 1500 }
    );
  }, [address]);

  const query = useQuery({
    enabled: Boolean(address) && canRunQuery,
    queryFn: fetchMutedWords,
    queryKey: [MUTED_WORDS_QUERY_KEY, address],
    // A signed-out session is refused every time.
    retry: 1,
    // Only the settings page changes the list, and it writes what it changed
    // into this same entry.
    staleTime: Number.POSITIVE_INFINITY
  });

  useEffect(() => {
    syncSnapshot(address, query.data);
  }, [address, query.data]);
};

const useMutedWords = () => {
  const queryClient = useQueryClient();
  const { currentAccount } = useAccountStore();
  const address = currentAccount?.address?.toLowerCase() ?? null;

  const query = useQuery({
    enabled: Boolean(address),
    queryFn: fetchMutedWords,
    queryKey: [MUTED_WORDS_QUERY_KEY, address],
    staleTime: 60_000
  });

  useEffect(() => {
    syncSnapshot(address, query.data);
  }, [address, query.data]);

  const cacheWords = (words: MutedWord[]): MutedWord[] => {
    if (address) {
      queryClient.setQueryData([MUTED_WORDS_QUERY_KEY, address], words);
      setMutedWordsSnapshot(address, words);
    }

    return words;
  };

  const addMutation = useMutation({
    mutationFn: addMutedWord,
    onSuccess: cacheWords
  });

  const updateMutation = useMutation({
    mutationFn: ({ expiresAt, id }: { expiresAt: string | null; id: string }) =>
      updateMutedWordExpiry(id, expiresAt),
    onSuccess: cacheWords
  });

  const removeMutation = useMutation({
    mutationFn: removeMutedWord,
    onSuccess: cacheWords
  });

  return {
    addMutedWord: (input: AddMutedWordInput) => addMutation.mutateAsync(input),
    error: query.error,
    isAdding: addMutation.isPending,
    isLoading: query.isLoading,
    isRemoving: removeMutation.isPending,
    isUpdating: updateMutation.isPending,
    removeMutedWord: (id: string) => removeMutation.mutateAsync(id),
    updateMutedWordExpiry: (id: string, expiresAt: string | null) =>
      updateMutation.mutateAsync({ expiresAt, id }),
    words: query.data ?? []
  };
};

export default useMutedWords;
