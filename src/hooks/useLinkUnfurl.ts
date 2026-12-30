import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  fetchLinkUnfurl,
  LINK_UNFURL_STALE_MS,
  linkUnfurlStaleTime
} from "@/helpers/linkUnfurl";
import { readRememberedLinkUnfurl } from "@/helpers/linkUnfurlMemory";
import { linkUnfurlQueryKey } from "@/helpers/prefetchLinkUnfurls";

const useLinkUnfurl = (url: string | null) => {
  // A preview seen before paints on the first frame instead of growing the
  // row from the compact skeleton; it still revalidates once stale.
  const remembered = url ? readRememberedLinkUnfurl(url) : null;

  return useQuery({
    enabled: Boolean(url),
    gcTime: LINK_UNFURL_STALE_MS,
    initialData: remembered?.payload,
    initialDataUpdatedAt: remembered?.at,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => fetchLinkUnfurl(url ?? "", signal),
    queryKey: linkUnfurlQueryKey(url ?? ""),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    retryOnMount: false,
    staleTime: linkUnfurlStaleTime
  });
};

export default useLinkUnfurl;
