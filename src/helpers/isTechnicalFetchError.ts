const TECHNICAL_FETCH_ERROR =
  /failed to fetch|network ?error|load failed|network request failed|gateway timeout|err_failed|econnreset|fetch failed|networkerror when attempting to fetch/i;

export const getErrorMessageText = (error?: {
  message?: string;
  networkError?: { message?: string } | Error | null;
}): string => {
  if (!error) {
    return "";
  }

  if (typeof error.message === "string" && error.message.trim()) {
    return error.message.trim();
  }

  const networkMessage = error.networkError?.message;
  return typeof networkMessage === "string" ? networkMessage.trim() : "";
};

export const isTechnicalFetchError = (message: string): boolean => {
  const trimmed = message.trim();

  if (!trimmed) {
    return true;
  }

  return TECHNICAL_FETCH_ERROR.test(trimmed);
};
