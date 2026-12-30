import { useQuery } from "@tanstack/react-query";
import { fetchActivePremiumMemberAddressSet } from "@/helpers/supabase/fetchActivePremiumMembers";

const ALL_POSTS_PREMIUM_AUTHORS_STALE_MS = 60_000;
const EMPTY_PREMIUM_AUTHORS: ReadonlySet<string> = new Set();

export const useAllPostsPremiumAuthorEligibility = (
  /** Off until a feed is about to show posts that need the check. */
  enabled = true
): {
  eligiblePremiumAuthors: ReadonlySet<string>;
  isPending: boolean;
  requirePremiumAuthor: boolean;
} => {
  const query = useQuery({
    enabled,
    queryFn: fetchActivePremiumMemberAddressSet,
    queryKey: ["allPostsPremiumAuthors"],
    staleTime: ALL_POSTS_PREMIUM_AUTHORS_STALE_MS
  });

  const isPending = query.isPending;
  const requirePremiumAuthor = query.data?.ok === true;

  return {
    eligiblePremiumAuthors: query.data?.addresses ?? EMPTY_PREMIUM_AUTHORS,
    isPending,
    requirePremiumAuthor
  };
};
