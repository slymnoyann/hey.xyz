import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { isAddress } from "viem";
import {
  type AuthorSocialPaymentEarningsResult,
  resolveAuthorSocialPaymentEarnings
} from "@/helpers/accountAuthorEarnedPairKeys";
import {
  type AuthorSocialPaymentPublicationMeta,
  fetchAuthorSocialPaymentPublicationMetas,
  fingerprintAuthorSocialPaymentFeedPostKeys,
  WALLET_AUTHOR_SOCIAL_PAYMENT_KEY_MAX_PAGES
} from "@/helpers/accountAuthorSocialPaymentPublications";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";

export type {
  SocialPaymentPublicationEarningLine,
  SocialPaymentPublicationKind
} from "@/helpers/accountAuthorEarnedPairKeys";

const EMPTY_EARNINGS: AuthorSocialPaymentEarningsResult = {
  earnedPairKeys: new Set<string>(),
  earningLines: [],
  totalWei: 0n
};

const useAccountAuthorSocialPaymentTotalWei = (
  accountAddress: string | undefined | null
) => {
  const client = useApolloClient();
  const [publicationMetas, setPublicationMetas] = useState<
    AuthorSocialPaymentPublicationMeta[]
  >([]);
  const [keysPhase, setKeysPhase] = useState<"idle" | "loading" | "ready">(
    "idle"
  );

  useEffect(() => {
    if (!accountAddress) {
      setPublicationMetas([]);
      setKeysPhase("idle");
      return;
    }

    let cancelled = false;
    setKeysPhase("loading");
    setPublicationMetas([]);

    void (async () => {
      try {
        const collected = await fetchAuthorSocialPaymentPublicationMetas(
          client,
          accountAddress,
          { maxPages: WALLET_AUTHOR_SOCIAL_PAYMENT_KEY_MAX_PAGES }
        );

        if (!cancelled) {
          setPublicationMetas(collected);
          setKeysPhase("ready");
        }
      } catch {
        if (!cancelled) {
          setPublicationMetas([]);
          setKeysPhase("ready");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accountAddress, client]);

  const keysFingerprint = useMemo(
    () =>
      fingerprintAuthorSocialPaymentFeedPostKeys(
        publicationMetas.map(({ feedAddress, postId }) => ({
          feedAddress,
          postId
        }))
      ),
    [publicationMetas]
  );

  const sumQuery = useQuery({
    // Avoid wagmi `usePublicClient` — guest/cold path may lack WagmiProvider.
    enabled: Boolean(accountAddress && keysPhase === "ready"),
    queryFn: async (): Promise<AuthorSocialPaymentEarningsResult> => {
      if (publicationMetas.length === 0 || !accountAddress) {
        return EMPTY_EARNINGS;
      }

      if (!isAddress(accountAddress)) {
        return EMPTY_EARNINGS;
      }

      const publicClient = await getLazyLensPublicClient();

      return resolveAuthorSocialPaymentEarnings(
        publicClient,
        accountAddress,
        publicationMetas
      );
    },
    queryKey: [
      "accountAuthorSocialPaymentTotalWei",
      "v3",
      accountAddress,
      keysFingerprint
    ],
    staleTime: 60_000
  });

  const isPending =
    keysPhase === "loading" || (keysPhase === "ready" && sumQuery.isPending);

  return {
    earnedPairKeys: sumQuery.data?.earnedPairKeys ?? new Set<string>(),
    earningLines: sumQuery.data?.earningLines ?? [],
    isError: sumQuery.isError,
    isPending,
    totalWei: sumQuery.data?.totalWei
  };
};

export default useAccountAuthorSocialPaymentTotalWei;
