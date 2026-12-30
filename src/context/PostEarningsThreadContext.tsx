import { createContext, type ReactNode, useContext, useMemo } from "react";

interface PostEarningsThreadContextValue {
  threadRootAuthorAddress: string | null;
}

const PostEarningsThreadContext =
  createContext<PostEarningsThreadContextValue | null>(null);

interface PostEarningsThreadProviderProps {
  children: ReactNode;
  threadRootAuthorAddress: string | null;
}

/**
 * `null` context means "no provider", so the value stays an object rather than
 * collapsing to the address. It is memoized because context updates bypass
 * `memo` and this provider wraps a whole thread.
 */
export const PostEarningsThreadProvider = ({
  children,
  threadRootAuthorAddress
}: PostEarningsThreadProviderProps) => {
  const value = useMemo(
    () => ({ threadRootAuthorAddress }),
    [threadRootAuthorAddress]
  );

  return (
    <PostEarningsThreadContext.Provider value={value}>
      {children}
    </PostEarningsThreadContext.Provider>
  );
};

export const usePostEarningsThreadContext =
  (): PostEarningsThreadContextValue | null =>
    useContext(PostEarningsThreadContext);
