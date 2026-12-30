import { useEffect } from "react";
import { hasActivePendingSocialPaymentFee } from "@/store/persisted/usePendingSocialPaymentFeeStore";

const useComposerBeforeUnloadGuard = (): void => {
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      if (!hasActivePendingSocialPaymentFee()) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);
};

export default useComposerBeforeUnloadGuard;
