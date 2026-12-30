import { withToast } from "@/helpers/lazyToast";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

const HEY_SESSION_ENDED_TOAST_ID = "hey-session-ended";

export const notifyHeySessionEnded = (): void => {
  const message = getStoredTranslator()("common.session.ended");

  withToast((toast) => {
    toast.warning(message, {
      duration: 11000,
      id: HEY_SESSION_ENDED_TOAST_ID
    });
  });
};
