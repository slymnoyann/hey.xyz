import { notifyHeySessionEnded } from "@/helpers/notifyHeySessionEnded";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import { clearSearchPostsMemory } from "@/helpers/search/searchPostsMemory";
import { stopApolloCachePersistence } from "@/indexer/apollo/persistCache";
import { signOut } from "@/store/persisted/useAuthStore";

interface EndHeySessionOptions {
  reloadTabs?: boolean;
}

export const endHeySession = (options?: EndHeySessionOptions): void => {
  notifyHeySessionEnded();
  // Never leave one session's cache behind for the next account on this device.
  stopApolloCachePersistence();
  clearSearchPostsMemory();
  signOut();
  if (options?.reloadTabs !== false) {
    reloadAllTabs();
  }
};
