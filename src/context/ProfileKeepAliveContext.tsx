import { createContext, type ReactNode, use, useContext } from "react";

const ProfileKeepAliveContext = createContext(true);

interface ProfileKeepAliveProviderProps {
  children: ReactNode;
  isProfileVisible: boolean;
}

/**
 * The flag is the context value itself. Wrapping it in an object would hand
 * every consumer a fresh reference on each parent render, and context updates
 * bypass `memo` — every post in the feed would re-render on navigation.
 */
export const ProfileKeepAliveProvider = ({
  children,
  isProfileVisible
}: ProfileKeepAliveProviderProps) => (
  <ProfileKeepAliveContext.Provider value={isProfileVisible}>
    {children}
  </ProfileKeepAliveContext.Provider>
);

export const useProfileKeepAliveVisible = (): boolean =>
  useContext(ProfileKeepAliveContext);

/**
 * Same flag, but only subscribed to when `enabled`. Feed rows need it solely
 * while they own a view transition; the rest should not re-render when a page
 * opens over the feed.
 */
export const useProfileKeepAliveVisibleWhen = (enabled: boolean): boolean =>
  enabled ? use(ProfileKeepAliveContext) : true;
