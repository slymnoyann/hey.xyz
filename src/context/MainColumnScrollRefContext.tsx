import { createContext, type RefObject, useContext } from "react";

const MainColumnScrollRefContext =
  createContext<RefObject<HTMLElement | null> | null>(null);

export const MainColumnScrollRefProvider = MainColumnScrollRefContext.Provider;

export const useMainColumnScrollRef = (): RefObject<HTMLElement | null> => {
  const ctx = useContext(MainColumnScrollRefContext);

  if (!ctx) {
    throw new Error(
      "useMainColumnScrollRef must be used within MainColumnScrollRefProvider"
    );
  }

  return ctx;
};

export const useOptionalMainColumnScrollRef =
  (): RefObject<HTMLElement | null> | null =>
    useContext(MainColumnScrollRefContext);
