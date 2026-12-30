import { createContext, type ReactNode, useContext } from "react";

const PostKeepAliveContext = createContext(true);

interface PostKeepAliveProviderProps {
  children: ReactNode;
  isPostVisible: boolean;
}

/**
 * The flag is the context value itself. Wrapping it in an object would hand
 * every consumer a fresh reference on each parent render, and context updates
 * bypass `memo` — every post in the feed would re-render on navigation.
 */
export const PostKeepAliveProvider = ({
  children,
  isPostVisible
}: PostKeepAliveProviderProps) => (
  <PostKeepAliveContext.Provider value={isPostVisible}>
    {children}
  </PostKeepAliveContext.Provider>
);

export const usePostKeepAliveVisible = (): boolean =>
  useContext(PostKeepAliveContext);
