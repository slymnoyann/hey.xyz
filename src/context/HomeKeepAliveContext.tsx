import { createContext, type ReactNode, use, useContext } from "react";

const HomeKeepAliveContext = createContext(true);

interface HomeKeepAliveProviderProps {
  children: ReactNode;
  isHomeVisible: boolean;
}

/**
 * The flag is the context value itself. Wrapping it in an object would hand
 * every consumer a fresh reference on each parent render, and context updates
 * bypass `memo` — every post in the feed would re-render on navigation.
 */
export const HomeKeepAliveProvider = ({
  children,
  isHomeVisible
}: HomeKeepAliveProviderProps) => (
  <HomeKeepAliveContext.Provider value={isHomeVisible}>
    {children}
  </HomeKeepAliveContext.Provider>
);

export const useHomeKeepAliveVisible = (): boolean =>
  useContext(HomeKeepAliveContext);

/**
 * Same flag, but only subscribed to when `enabled`. Feed rows need it solely
 * while they own a view transition; the rest should not re-render when a page
 * opens over the feed.
 */
export const useHomeKeepAliveVisibleWhen = (enabled: boolean): boolean =>
  enabled ? use(HomeKeepAliveContext) : true;
