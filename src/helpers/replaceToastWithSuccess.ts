import type { ExternalToast } from "sonner";
import { toast } from "sonner";

interface ReplaceToastWithSuccessOptions {
  action?: ExternalToast["action"];
  duration?: number;
}

export const replaceToastWithSuccess = (
  toastId: string | number,
  message: string,
  options: ReplaceToastWithSuccessOptions = {}
) => {
  toast.success(message, {
    action: options.action ?? undefined,
    cancel: undefined,
    duration: options.duration,
    id: toastId
  });
};

export const replaceToastWithLoading = (
  toastId: string | number,
  message: string
) => {
  toast.loading(message, {
    action: undefined,
    cancel: undefined,
    id: toastId
  });
};

export default replaceToastWithSuccess;
