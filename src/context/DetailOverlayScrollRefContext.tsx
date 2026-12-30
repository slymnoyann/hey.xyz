import { createContext, type RefObject, useContext } from "react";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";

const DetailOverlayScrollRefContext =
  createContext<RefObject<HTMLElement | null> | null>(null);

export const DetailOverlayScrollRefProvider =
  DetailOverlayScrollRefContext.Provider;

const useOptionalDetailOverlayScrollRef =
  (): RefObject<HTMLElement | null> | null =>
    useContext(DetailOverlayScrollRefContext);

export const useActiveScrollContainerRef =
  (): RefObject<HTMLElement | null> | null => {
    const detailOverlayScrollRef = useOptionalDetailOverlayScrollRef();
    const mainColumnScrollRef = useOptionalMainColumnScrollRef();

    return detailOverlayScrollRef ?? mainColumnScrollRef;
  };
