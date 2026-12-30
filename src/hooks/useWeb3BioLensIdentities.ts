import { useQuery } from "@tanstack/react-query";
import {
  fetchWeb3BioLensIdentities,
  web3BioLensQueryKey
} from "@/helpers/supabase/fetchWeb3BioLensIdentities";

const WEB3_BIO_LENS_STALE_MS = 5 * 60_000;

const useWeb3BioLensIdentities = (owner: string | null | undefined) => {
  const normalizedOwner = owner?.trim().toLowerCase() ?? "";

  return useQuery({
    enabled: normalizedOwner.length > 0,
    gcTime: WEB3_BIO_LENS_STALE_MS,
    queryFn: ({ signal }) =>
      fetchWeb3BioLensIdentities(normalizedOwner, signal),
    queryKey: web3BioLensQueryKey(normalizedOwner),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: WEB3_BIO_LENS_STALE_MS
  });
};

export default useWeb3BioLensIdentities;
