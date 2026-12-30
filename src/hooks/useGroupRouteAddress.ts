import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import {
  getGroupSlugsVersion,
  isGroupAddress,
  isGroupSlugRegistryLoaded,
  loadGroupSlugs,
  readGroupPathSegment,
  resolveGroupSegment,
  subscribeGroupSlugs
} from "@/helpers/groupSlugs";

interface GroupRouteAddress {
  /** The address every group query takes, once known. */
  address: string | undefined;
  /** True when the path names a slug no registry entry resolves. */
  notFound: boolean;
}

/**
 * The community a `/g/…` path is about, whether it names the address or the
 * readable slug. Reads the pathname rather than route params because the
 * community page also renders in a persistent layer outside the route tree.
 */
const useGroupRouteAddress = (): GroupRouteAddress => {
  const { pathname } = useLocation();
  useSyncExternalStore(
    subscribeGroupSlugs,
    getGroupSlugsVersion,
    getGroupSlugsVersion
  );
  const segment = readGroupPathSegment(pathname);
  const address = resolveGroupSegment(segment) ?? undefined;
  const needsRegistry =
    Boolean(segment) && !address && !isGroupAddress(segment);

  // On any community page: a slug path needs it to resolve, an address path
  // needs it so the canonical URL and links use the slug.
  useEffect(() => {
    if (segment) {
      void loadGroupSlugs();
    }
  }, [segment]);

  return {
    address,
    notFound: needsRegistry && isGroupSlugRegistryLoaded()
  };
};

export default useGroupRouteAddress;
