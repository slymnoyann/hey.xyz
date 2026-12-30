import { WALLET_ERRORS } from "@/data/errors";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { withToast } from "@/helpers/lazyToast";
import { recoverFromStaleAsset } from "@/helpers/registerStaleAssetReload";
import {
  isInternalRuntimeError,
  isNetworkFailureMessage
} from "@/helpers/runtimeErrorMessage";
import { offerSignlessRepair } from "@/helpers/signless/signlessSetupPrompt";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";

const FORBIDDEN_ERROR_PREFIX =
  "Forbidden - Failed to generate source stamp: App rejected verification request:";
const CONNECTOR_ERROR = "Connector not connected";

interface ErrorPayload {
  message?: string;
  data?: {
    message?: string;
  };
}

const getMessage = (err?: unknown): string | undefined => {
  if (!err) return undefined;
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;

  const error = err as ErrorPayload;
  return error.data?.message ?? error.message;
};

const extractUserFacingMessage = (error?: unknown): string | undefined => {
  const message = getMessage(error);
  if (!message) {
    return undefined;
  }

  if (message.includes("viem")) {
    const formatted = formatUnknownErrorForLog(error);
    const shortMessage =
      typeof formatted.shortMessage === "string"
        ? formatted.shortMessage
        : undefined;
    const revertNote =
      typeof formatted.revertNote === "string"
        ? formatted.revertNote
        : undefined;

    return shortMessage ?? revertNote ?? message.split("\n")[0];
  }

  return message;
};

const handleRefreshClick = (): void => {
  window.location.reload();
};

/**
 * A stack is the only clue that turns "i is not a function" back into a file
 * and line, and the toast has no room for it. Log it before replacing the text
 * with copy the poster can act on.
 */
const showInternalErrorToast = (error: unknown, message: string): void => {
  const translator = getStoredTranslator();

  console.error("[Hey] unexpected runtime error", {
    ...formatUnknownErrorForLog(error),
    rawMessage: message,
    stack: error instanceof Error ? error.stack : undefined
  });

  // A minified TypeError is also how a chunk that evaluated out of order
  // surfaces. Recovery re-checks for a newer deploy before reloading, so a
  // genuine bug in an up-to-date tab is left alone.
  void recoverFromStaleAsset(error);

  withToast((toast) => {
    toast.error(translator("common.errors.appNeedsRefresh"), {
      action: {
        label: translator("shared.error.refresh"),
        onClick: handleRefreshClick
      },
      duration: 12_000,
      id: "error"
    });
  });
};

/**
 * Failures that mean this browser's silent posting key is missing or no longer
 * registered. The reader can fix them in one step, so they open the repair
 * dialog instead of a toast that only says "complete setup" with nowhere to
 * go.
 */
const SIGNLESS_SETUP_MESSAGES = new Set<string>([
  WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY,
  "Silent posting session key is missing. Complete setup to continue.",
  "Silent posting session key is not registered as an account manager."
]);

const errorToast = (error?: unknown): void => {
  // Closing or declining a wallet prompt is a choice, not a failure.
  if (isUserRejectedError(error)) {
    return;
  }

  const message = extractUserFacingMessage(error);

  if (!message) return;

  if (SIGNLESS_SETUP_MESSAGES.has(message.trim()) && offerSignlessRepair()) {
    return;
  }

  if (message.includes(FORBIDDEN_ERROR_PREFIX)) {
    withToast((toast) => {
      toast.error(
        translateErrorMessage(
          message.replace(FORBIDDEN_ERROR_PREFIX, "").trim()
        ),
        { id: "error" }
      );
    });
    return;
  }

  if (message.includes(CONNECTOR_ERROR)) {
    withToast((toast) => {
      toast.error(getStoredTranslator()("shared.wallet.connectOrSwitch"), {
        id: "connector-error"
      });
    });
    return;
  }

  if (isInternalRuntimeError(message)) {
    showInternalErrorToast(error, message);
    return;
  }

  if (isNetworkFailureMessage(message)) {
    withToast((toast) => {
      toast.error(getStoredTranslator()("common.errors.checkConnection"), {
        id: "error"
      });
    });
    return;
  }

  withToast((toast) => {
    toast.error(translateErrorMessage(message), { id: "error" });
  });
};

export default errorToast;
