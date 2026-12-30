import { useEffect } from "react";
import { markPendingFeesUserAbandoned } from "@/helpers/pendingSocialPaymentFee/markPendingFeesUserAbandoned";
import { hasActivePendingSocialPaymentFee } from "@/store/persisted/usePendingSocialPaymentFeeStore";

const usePendingFeeUnloadGuard = (): void => {
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasActivePendingSocialPaymentFee()) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    };

    const handlePageHide = () => {
      if (!hasActivePendingSocialPaymentFee()) {
        return;
      }

      markPendingFeesUserAbandoned();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []);
};

export default usePendingFeeUnloadGuard;
