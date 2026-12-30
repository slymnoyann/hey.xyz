import {
  ApolloLink,
  type FetchResult,
  fromPromise,
  type NextLink,
  Observable,
  type Operation
} from "@apollo/client";
import {
  readEarlyPostStart,
  takeEarlyPostResponse
} from "@/helpers/earlyPostResponses";
import { takeServerResponse } from "@/helpers/serverResponses";

const isUsable = (payload: unknown): payload is FetchResult => {
  const result = payload as FetchResult | null;

  return Boolean(result?.data) && !result?.errors?.length;
};

const answer = (
  operation: Operation,
  forward: NextLink
): Observable<FetchResult> => {
  const headers = operation.getContext().headers as
    | Record<string, string>
    | undefined;
  const early = takeEarlyPostResponse(
    operation.operationName,
    operation.variables.request,
    headers?.["X-Access-Token"] ?? null
  );

  if (!early) {
    // Guest answers only: the server never sees a signed-in reader.
    const data = headers?.["X-Access-Token"]
      ? null
      : takeServerResponse(
          operation.operationName,
          operation.variables.request
        );

    return data ? Observable.of({ data }) : forward(operation);
  }

  return fromPromise(early).flatMap((payload) =>
    isUsable(payload) ? Observable.of(payload) : forward(operation)
  );
};

/**
 * Answers the first `Post`, `PostReferences` and home feed page from the
 * requests that left before the bundle ran, and any first query the server
 * already answered while drawing the page. Sits after `authLink`, so the
 * session the request is about to use is the one compared.
 */
export const earlyPostLink = new ApolloLink((operation, forward) => {
  const start = readEarlyPostStart(operation.operationName);

  return start
    ? fromPromise(start).flatMap(() => answer(operation, forward))
    : answer(operation, forward);
});
