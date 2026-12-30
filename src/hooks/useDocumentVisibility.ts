import { useEffect, useState } from "react";

export const useDocumentVisibility = (): boolean => {
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof document === "undefined") {
      return true;
    }

    return !document.hidden;
  });

  useEffect(() => {
    const onVisibilityChange = (): void => {
      setIsVisible(!document.hidden);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return isVisible;
};
