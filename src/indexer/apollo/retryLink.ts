import { RetryLink } from "@apollo/client/link/retry";

const NON_RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

const getErrorStatusCode = (error: unknown): number | null => {
  if (!error || typeof error !== "object") {
    return null;
  }

  const candidate = error as {
    networkError?: { statusCode?: unknown };
    statusCode?: unknown;
  };
  const raw = candidate.statusCode ?? candidate.networkError?.statusCode;

  return typeof raw === "number" ? raw : null;
};

const isFailedFetchError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") {
    return false;
  }

  const name =
    "name" in error && typeof error.name === "string" ? error.name : "";
  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : "";

  return (
    name === "TypeError" ||
    /failed to fetch|load failed|networkerror|network request failed/i.test(
      message
    )
  );
};

export const shouldRetryApolloRequest = (error: unknown): boolean => {
  if (!error) {
    return false;
  }

  const status = getErrorStatusCode(error);
  if (status !== null && NON_RETRYABLE_STATUS_CODES.has(status)) {
    return false;
  }

  if (status === null && isFailedFetchError(error)) {
    return false;
  }

  return true;
};

const retryLink = new RetryLink({
  attempts: {
    max: 2,
    retryIf: (error) => shouldRetryApolloRequest(error)
  },
  delay: { initial: 300, jitter: true, max: 2000 }
});

export default retryLink;
