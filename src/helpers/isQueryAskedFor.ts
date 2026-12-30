import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** True when the answer to a query is already here or on its way. */
export const isQueryAskedFor = (
  queryClient: QueryClient,
  queryKey: QueryKey
): boolean => {
  // A disabled `useQuery` leaves an entry too: neither fetching nor filled.
  const state = queryClient.getQueryState(queryKey);

  return state?.fetchStatus === "fetching" || state?.data !== undefined;
};
