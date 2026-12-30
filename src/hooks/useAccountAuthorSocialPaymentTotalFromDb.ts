import { useQuery } from "@tanstack/react-query";
import { readServerViewSeededEarningsWei } from "@/helpers/serverViewSeed";
import { fetchAuthorPayoutTotalByAddress } from "@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard";

interface UseAccountAuthorSocialPaymentTotalFromDbResult {
  isPending: boolean;
  totalWei: bigint | undefined;
}

const useAccountAuthorSocialPaymentTotalFromDb = (
  accountAddress: string | undefined | null
): UseAccountAuthorSocialPaymentTotalFromDbResult => {
  const seededWei = readServerViewSeededEarningsWei(accountAddress);
  const query = useQuery({
    enabled: Boolean(accountAddress?.trim()),
    initialData: seededWei,
    initialDataUpdatedAt: seededWei !== undefined ? Date.now() : undefined,
    queryFn: async (): Promise<bigint | null> => {
      if (!accountAddress) {
        return null;
      }

      const row = await fetchAuthorPayoutTotalByAddress(accountAddress);

      if (!row) {
        return null;
      }

      const totalWei = BigInt(row.total_author_wei);

      if (totalWei <= 0n) {
        return null;
      }

      return totalWei;
    },
    queryKey: [
      "accountAuthorSocialPaymentTotalDb",
      accountAddress?.trim().toLowerCase() ?? ""
    ],
    staleTime: 60_000
  });

  return {
    isPending: query.isPending,
    totalWei: query.data ?? undefined
  };
};

export default useAccountAuthorSocialPaymentTotalFromDb;
