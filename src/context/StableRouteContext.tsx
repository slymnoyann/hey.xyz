import { type ReactNode, useContext, useRef } from "react";
import {
  UNSAFE_LocationContext as LocationContext,
  UNSAFE_RouteContext as RouteContext
} from "react-router";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { useProfileKeepAliveVisible } from "@/context/ProfileKeepAliveContext";

interface StableRouteProviderProps {
  children: ReactNode;
}

/**
 * Holds the router contexts of a feed still while its keep-alive layer is
 * covered. Every link, avatar and action in a row reads them, and context
 * updates bypass `memo`, so opening a post and going back re-rendered every
 * row of a feed nobody was looking at. Rows only need the URL of the page they
 * belong to, and that does not change under an overlay.
 */
export const StableRouteProvider = ({ children }: StableRouteProviderProps) => {
  const location = useContext(LocationContext);
  const route = useContext(RouteContext);
  const isHomeVisible = useHomeKeepAliveVisible();
  const isProfileVisible = useProfileKeepAliveVisible();
  const heldRef = useRef({ location, route });

  const held = heldRef.current.location.location;
  const next = location.location;
  const isSameUrl =
    held.pathname === next.pathname &&
    held.search === next.search &&
    held.hash === next.hash;

  if (isHomeVisible && isProfileVisible && !isSameUrl) {
    heldRef.current = { location, route };
  }

  return (
    <LocationContext.Provider value={heldRef.current.location}>
      <RouteContext.Provider value={heldRef.current.route}>
        {children}
      </RouteContext.Provider>
    </LocationContext.Provider>
  );
};
