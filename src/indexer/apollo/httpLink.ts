import type { Operation } from "@apollo/client";
import { BatchHttpLink } from "@apollo/client/link/batch-http";
import type { Printer } from "@apollo/client/link/http/selectHttpOptionsAndBody";
import type { ASTNode } from "graphql";
import { LENS_API_URL } from "@/data/constants";
import { compactGraphql } from "@/helpers/compactGraphql";
import lensFetch from "@/helpers/lensFetch";

/**
 * Full-text post search is the one Lens read that can take many seconds: a
 * common word ("lens", "ethereum") measured 17–18s, a rare one under 1s. In a
 * shared batch the whole POST answers when its slowest operation does, so a
 * search batched with the communities query or the stats of posts already on
 * screen made all of them wait those 17 seconds. Such operations (and post
 * reads filtered by tag, which can be just as slow) get a batch of their own.
 */
export const isSlowSearchOperation = (operation: Operation): boolean => {
  if (!/^Posts/.test(operation.operationName ?? "")) {
    return false;
  }

  const filter = (
    operation.variables as {
      request?: {
        filter?: { metadata?: { tags?: unknown }; searchQuery?: unknown };
      };
    }
  )?.request?.filter;
  const searchQuery = filter?.searchQuery;

  return (
    (typeof searchQuery === "string" && searchQuery.length > 0) ||
    Boolean(filter?.metadata?.tags)
  );
};

/**
 * Large answers that something small must not wait for. Notifications load for
 * the badge, behind whatever page is open, and used to share a batch with the
 * first posts of the home feed and of the reader's own profile; fifty accounts
 * held back the three profiles on top of the Connect list.
 */
const SEPARATE_OPERATIONS = new Set(["AccountsBulk", "Notifications"]);

let soloBatchSeq = 0;

/** Apollo's default grouping; slow and large reads travel separately. */
export const resolveBatchKey = (operation: Operation): string => {
  const context = operation.getContext();
  const sharedKey = `${LENS_API_URL}${JSON.stringify({
    credentials: context.credentials,
    headers: context.headers,
    http: context.http,
    options: context.fetchOptions
  })}`;

  if (isSlowSearchOperation(operation)) {
    soloBatchSeq += 1;
    return `solo:${soloBatchSeq}:${sharedKey}`;
  }

  return SEPARATE_OPERATIONS.has(operation.operationName)
    ? `${operation.operationName}:${sharedKey}`
    : sharedKey;
};

const sentTexts = new WeakMap<ASTNode, string>();

const printCompact: Printer = (query, print) => {
  const text = sentTexts.get(query) ?? compactGraphql(print(query));
  sentTexts.set(query, text);

  return text;
};

/**
 * Lens accepts a JSON array body and answers with a matching array, so
 * same-tick operations (premium tier, follow status, translation warmup …)
 * collapse into one POST instead of one request each. Mutations are never
 * batched by Apollo, and operations with different headers stay separate.
 */
const httpLink = new BatchHttpLink({
  batchInterval: 10,
  batchKey: resolveBatchKey,
  batchMax: 10,
  fetch: lensFetch,
  print: printCompact,
  uri: LENS_API_URL
});

export default httpLink;
