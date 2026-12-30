const CONFIGURE_CALL_REVERTED_SELECTOR = "0xdd85aebc";
export const INVALID_MSG_SENDER_REVERT_SELECTOR = "0x3bfe162b";
export const REQUIRED_RULE_REVERTED_SELECTOR = "0xd879e7a4";
const INVALID_PARAMETER_REVERT_SELECTOR = "0x6771e392";
const ERROR_STRING_REVERT_SELECTOR = "0x08c379a0";
export const ZERO_ADDRESS_REVERT_SELECTOR = "0xd92e233d";

const REVERT_SELECTOR_NOTES: Record<string, string> = {
  [CONFIGURE_CALL_REVERTED_SELECTOR]:
    "ConfigureCallReverted(): a required post rule's configure() reverted. For V2 group original posts this is usually NativePaymentHelperUnderfunded: Lens simulated createPost without the 0.09 GHO helper value.",
  [ZERO_ADDRESS_REVERT_SELECTOR]:
    "ZeroAddress(): payForInteraction was called with feed 0x0. Profile posts use LENS_GLOBAL_FEED; decode the Lens createPost target before prepaid if GraphQL omitted feed.",
  [INVALID_MSG_SENDER_REVERT_SELECTOR]:
    "InvalidMsgSender(): the contract reverted because msg.sender is not the allowed caller. For Lens post-action modules this usually means the call must go through the Lens Action Hub on this chain; a direct EOA→module call reverts. Also check: correct chain, correct SocialPayment module proxy address in the app, and that the API-built tx targets the hub flow.",
  [REQUIRED_RULE_REVERTED_SELECTOR]:
    "RequiredRuleReverted(): a required post or feed rule reverted (often NotPrepaid when prepay payer != createPost author).",
  [INVALID_PARAMETER_REVERT_SELECTOR]:
    "InvalidParameter(): Action Hub or Social Payment module rejected the postId, feed, or module params. Common when the publication is not indexed yet, feed/postId mismatch, or configure params do not match the on-chain post.",
  [ERROR_STRING_REVERT_SELECTOR]:
    "Error(string): contract reverted with a legacy revert message; inspect revertHex for ABI-encoded reason text."
};

const explainEvmRevertData = (data: string | undefined): string | null => {
  if (!data?.startsWith("0x") || data.length < 10) {
    return null;
  }
  const selector = (data.slice(0, 10) as string).toLowerCase();
  const note = REVERT_SELECTOR_NOTES[selector];

  if (note) {
    return note;
  }

  if (
    selector === ERROR_STRING_REVERT_SELECTOR &&
    data.length > 10 &&
    data.length % 2 === 0
  ) {
    return REVERT_SELECTOR_NOTES[ERROR_STRING_REVERT_SELECTOR];
  }

  return null;
};

export const decodeRevertReasonLabel = (error: unknown): string | null => {
  const revertHex = findRevertDataHex(error);

  if (!revertHex) {
    return null;
  }

  const selector = revertHex.slice(0, 10).toLowerCase();

  if (selector === ERROR_STRING_REVERT_SELECTOR) {
    return "Error(string)";
  }

  if (selector === INVALID_MSG_SENDER_REVERT_SELECTOR) {
    return "InvalidMsgSender";
  }

  if (selector === REQUIRED_RULE_REVERTED_SELECTOR) {
    return "RequiredRuleReverted";
  }

  if (selector === CONFIGURE_CALL_REVERTED_SELECTOR) {
    return "ConfigureCallReverted";
  }

  if (selector === INVALID_PARAMETER_REVERT_SELECTOR) {
    return "InvalidParameter";
  }

  if (selector === ZERO_ADDRESS_REVERT_SELECTOR) {
    return "ZeroAddress";
  }

  return selector;
};

export const isLikelyDuplicateConfigureRevert = (error: unknown): boolean => {
  const label = decodeRevertReasonLabel(error);
  const message =
    error instanceof Error
      ? `${error.message} ${String((error as { details?: string }).details ?? "")}`
      : String(error);

  const normalized = message.toLowerCase();

  if (normalized.includes("already configured")) {
    return true;
  }

  if (normalized.includes("post action already")) {
    return true;
  }

  return label === "InvalidParameter";
};

const REVERT_SELECTOR_REGEX = /0x[a-fA-F0-9]{8}\b/g;

export const findRevertDataHex = (
  error: unknown,
  depth = 0
): string | undefined => {
  if (depth > 8) {
    return undefined;
  }
  if (typeof error === "string") {
    const m = error.match(/0x[a-fA-F0-9]{8,}/);
    return m?.[0];
  }
  if (!error || typeof error !== "object") {
    return undefined;
  }

  const record = error as Record<string, unknown>;

  if (typeof record.data === "string" && record.data.startsWith("0x")) {
    return record.data;
  }

  for (const key of ["details", "message", "shortMessage"]) {
    const v = record[key];
    if (typeof v === "string") {
      const m = v.match(REVERT_SELECTOR_REGEX);
      if (m?.[0]) {
        return m[0].length >= 10 ? m[0] : undefined;
      }
    }
  }

  const cause = record.cause;
  if (cause) {
    return findRevertDataHex(cause, depth + 1);
  }

  return undefined;
};

export const formatUnknownErrorForLog = (
  error: unknown
): Record<string, unknown> => {
  if (!(error instanceof Error)) {
    return { value: error };
  }

  const e = error as Error &
    Record<string, unknown> & {
      cause?: unknown;
    };

  const revertHex = findRevertDataHex(error);
  const revertNote = explainEvmRevertData(revertHex);

  return {
    cause:
      e.cause instanceof Error ? formatUnknownErrorForLog(e.cause) : e.cause,
    data: e.data,
    details: e.details,
    message: e.message,
    name: e.name,
    revertHex,
    revertLabel: decodeRevertReasonLabel(error),
    revertNote,
    shortMessage: e.shortMessage
  };
};
