import type { ExternalToast } from "sonner";
import { toast } from "sonner";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

export type FeePipelineToastVariant = "error" | "warning";

export interface FeePipelineToastAction {
  label: string;
  onClick: () => void;
}

interface FeePipelineToastContent {
  description?: string;
  title: string;
}

interface ShowFeePipelineToastOptions extends FeePipelineToastContent {
  action?: FeePipelineToastAction;
  duration?: number;
  id?: ExternalToast["id"];
  variant?: FeePipelineToastVariant;
}

const DEFAULT_DURATION_MS = 60_000;

export const splitFeePipelineToastMessage = (
  message: string
): FeePipelineToastContent => {
  const emDashSplit = message.split(/\s+[—–]\s+/);

  if (emDashSplit.length >= 2) {
    return {
      description: emDashSplit.slice(1).join(", ").trim(),
      title: emDashSplit[0]?.trim() ?? message
    };
  }

  const sentenceSplit = message.match(/^(.+?[.!?…])\s+(.+)$/);

  if (sentenceSplit) {
    return {
      description: sentenceSplit[2]?.trim(),
      title: sentenceSplit[1]?.trim() ?? message
    };
  }

  return { title: message };
};

export const getFeePipelineRetryActionLabel = (): string => {
  const t = getStoredTranslator();
  return t("post.feePipeline.retryNow");
};

/**
 * Uses the standard toast (title + description + action) so fee notices look
 * like every other toast; only the long default duration is specific here.
 */
const showFeePipelineToast = ({
  action,
  description,
  duration = DEFAULT_DURATION_MS,
  id,
  title,
  variant = "error"
}: ShowFeePipelineToastOptions): void => {
  const show = variant === "warning" ? toast.warning : toast.error;

  show(title, {
    action: action
      ? { label: action.label, onClick: () => action.onClick() }
      : undefined,
    description,
    duration,
    id
  });
};

export const showFeePipelineErrorToast = (
  message: string,
  options: Omit<
    ShowFeePipelineToastOptions,
    "title" | "description" | "variant"
  > &
    Partial<FeePipelineToastContent> = {}
): void => {
  const split = splitFeePipelineToastMessage(message);

  showFeePipelineToast({
    ...options,
    description: options.description ?? split.description,
    title: options.title ?? split.title,
    variant: "error"
  });
};

export const showFeePipelineWarningToast = (
  message: string,
  options: Omit<
    ShowFeePipelineToastOptions,
    "title" | "description" | "variant"
  > &
    Partial<FeePipelineToastContent> = {}
): void => {
  const split = splitFeePipelineToastMessage(message);

  showFeePipelineToast({
    ...options,
    description: options.description ?? split.description,
    title: options.title ?? split.title,
    variant: "warning"
  });
};
