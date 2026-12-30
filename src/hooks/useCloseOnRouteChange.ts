import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

const useCloseOnRouteChange = (isOpen: boolean, onClose?: () => void) => {
  const { pathname } = useLocation();
  const openedOnPathnameRef = useRef<string | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      openedOnPathnameRef.current = null;
      return;
    }

    if (openedOnPathnameRef.current === null) {
      openedOnPathnameRef.current = pathname;
      return;
    }

    if (openedOnPathnameRef.current === pathname) {
      return;
    }

    // Query updates (share text, filters) replace history without leaving the
    // page. Close once per pathname change so a confirm dialog can stay dismissed.
    openedOnPathnameRef.current = pathname;
    onCloseRef.current?.();
  }, [isOpen, pathname]);
};

export default useCloseOnRouteChange;
