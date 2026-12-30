import { createContext, type ReactNode, useContext } from "react";

const FeedTranslateScopeContext = createContext<string | null>(null);

interface FeedTranslateScopeProviderProps {
  children: ReactNode;
  feedPostId: string;
}

export const FeedTranslateScopeProvider = ({
  children,
  feedPostId
}: FeedTranslateScopeProviderProps) => (
  <FeedTranslateScopeContext.Provider value={feedPostId}>
    {children}
  </FeedTranslateScopeContext.Provider>
);

export const useFeedTranslatePostId = (): string | null =>
  useContext(FeedTranslateScopeContext);
