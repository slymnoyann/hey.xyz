import { createContext, useContext } from "react";

const FeedActiveContext = createContext<boolean>(true);

export const FeedActiveProvider = FeedActiveContext.Provider;

export const useFeedActive = (): boolean => useContext(FeedActiveContext);
