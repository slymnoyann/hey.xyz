import { useEffect, useSyncExternalStore } from "react";
import {
  getGroupPath,
  getGroupSlugsVersion,
  isGroupSlugRegistryLoaded,
  loadGroupSlugs,
  subscribeGroupSlugs
} from "@/helpers/groupSlugs";
import { scheduleIdle } from "@/helpers/scheduleIdle";

/**
 * A community link: `/g/{slug}` once the slug registry is in, `/g/{address}`
 * before that (the server redirects it to the slug). The registry is fetched
 * once, when the browser is idle, so links never wait on it.
 */
const useGroupPath = (address: string, suffix = ""): string => {
  useSyncExternalStore(
    subscribeGroupSlugs,
    getGroupSlugsVersion,
    getGroupSlugsVersion
  );

  useEffect(() => {
    if (isGroupSlugRegistryLoaded()) {
      return;
    }

    return scheduleIdle(
      () => {
        void loadGroupSlugs();
      },
      { delayMs: 1500, timeoutMs: 4000 }
    );
  }, []);

  return getGroupPath(address, suffix);
};

export default useGroupPath;
