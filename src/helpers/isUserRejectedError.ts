/**
 * WalletConnect / injected wallets reject with several shapes. Treat them as
 * intentional cancels so we do not toast "something went wrong".
 */
const isUserRejectedError = (error?: unknown): boolean => {
  if (!error) {
    return false;
  }

  if (typeof error === "object") {
    const name =
      "name" in error && typeof error.name === "string" ? error.name : "";
    const code = "code" in error ? error.code : undefined;

    if (
      name === "UserRejectedRequestError" ||
      name === "ConnectorUserRejectedError"
    ) {
      return true;
    }

    // EIP-1193 user rejected
    if (code === 4001 || code === "ACTION_REJECTED") {
      return true;
    }
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : typeof error === "object" &&
            error !== null &&
            "message" in error &&
            typeof error.message === "string"
          ? error.message
          : "";

  const normalized = message.toLowerCase();

  return (
    normalized.includes("user rejected") ||
    normalized.includes("user denied") ||
    normalized.includes("rejected the request") ||
    normalized.includes("request rejected") ||
    normalized.includes("connection request reset")
  );
};

export default isUserRejectedError;
