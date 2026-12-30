import { ApolloError } from "@apollo/client";
import type { ServerError } from "@apollo/client/link/utils";

const AUTH_GRAPHQL_CODES = new Set([
  "FORBIDDEN",
  "UNAUTHENTICATED",
  "UNAUTHORIZED"
]);

const TRANSIENT_HTTP_STATUS = new Set([408, 429, 502, 503, 504]);

const isApolloError = (error: unknown): error is ApolloError =>
  error instanceof ApolloError;

const getHttpStatus = (networkError: unknown): number | undefined => {
  if (
    networkError &&
    typeof networkError === "object" &&
    "statusCode" in networkError &&
    typeof (networkError as ServerError).statusCode === "number"
  ) {
    return (networkError as ServerError).statusCode;
  }
  return undefined;
};

const hasAuthGraphQLError = (error: ApolloError): boolean =>
  error.graphQLErrors.some((graphQLError) => {
    const code = graphQLError.extensions?.code;
    return (
      typeof code === "string" && AUTH_GRAPHQL_CODES.has(code.toUpperCase())
    );
  });

const isFetchFailureMessage = (message: string): boolean => {
  const lower = message.toLowerCase();
  return (
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("network request failed") ||
    lower.includes("load failed") ||
    lower.includes("fetch failed") ||
    lower.includes("the internet connection appears to be offline")
  );
};

/** True for offline, timeouts, and other errors where keeping tokens is safe. */
const isTransientSessionError = (error: unknown): boolean => {
  if (!error) {
    return false;
  }

  if (error instanceof Error) {
    if (error.message === "Refresh token is invalid or expired") {
      return false;
    }
    if (isFetchFailureMessage(error.message)) {
      return true;
    }
  }

  if (!isApolloError(error)) {
    return error instanceof TypeError;
  }

  const status = getHttpStatus(error.networkError);

  if (status !== undefined && TRANSIENT_HTTP_STATUS.has(status)) {
    return true;
  }

  if (error.networkError && !hasAuthGraphQLError(error)) {
    return true;
  }

  return false;
};

/** Only end the Hey JWT session when auth genuinely failed, not on flaky network. */
export const shouldEndHeySession = (error: unknown): boolean => {
  if (!error) {
    return false;
  }

  if (isTransientSessionError(error)) {
    return false;
  }

  if (error instanceof Error) {
    if (error.message === "Refresh token is invalid or expired") {
      return true;
    }
  }

  if (!isApolloError(error)) {
    return false;
  }

  const status = getHttpStatus(error.networkError);

  if (status === 401 || status === 403) {
    return true;
  }

  if (hasAuthGraphQLError(error)) {
    return true;
  }

  return false;
};
