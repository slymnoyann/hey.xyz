import { ApolloLink, type Operation } from "@apollo/client";

type GraphqlRequestTrigger =
  | "background-prefetch"
  | "initial"
  | "load-more"
  | "manual-refresh"
  | "modal-open"
  | "poll"
  | "unknown"
  | "user-action"
  | "visibility-change";

interface GraphqlRequestCounterEntry {
  count: number;
  duplicateCount: number;
  firstSeenAt: number;
  lastSeenAt: number;
  operationName: string;
  route: string;
  trigger: GraphqlRequestTrigger;
  variablesFingerprint: string;
}

declare global {
  interface Window {
    __HEY_GRAPHQL_REQUESTS__?: Map<string, GraphqlRequestCounterEntry>;
    __HEY_PRINT_GRAPHQL_REQUESTS__?: () => void;
  }
}

const DUPLICATE_WINDOW_MS = 2000;

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const object = value as Record<string, unknown>;
  return `{${Object.keys(object)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`)
    .join(",")}}`;
};

const inferTrigger = (operation: Operation): GraphqlRequestTrigger => {
  const contextTrigger = operation.getContext().requestTrigger;

  if (typeof contextTrigger === "string") {
    return contextTrigger as GraphqlRequestTrigger;
  }

  const name = operation.operationName.toLowerCase();
  const variables = operation.variables as {
    request?: { cursor?: unknown };
  };

  if (variables.request?.cursor) {
    return "load-more";
  }

  if (name.includes("notificationindicator")) {
    return "poll";
  }

  if (
    name.includes("postreferences") ||
    name.includes("whoreferenced") ||
    name.includes("whoexecuted")
  ) {
    return "modal-open";
  }

  if (
    name.includes("add") ||
    name.includes("bookmark") ||
    name.includes("delete") ||
    name.includes("edit") ||
    name.includes("repost") ||
    name.includes("undo")
  ) {
    return "user-action";
  }

  return "initial";
};

const ensureRequestStore = (): Map<string, GraphqlRequestCounterEntry> => {
  window.__HEY_GRAPHQL_REQUESTS__ ??= new Map();

  window.__HEY_PRINT_GRAPHQL_REQUESTS__ ??= () => {
    const rows = [...(window.__HEY_GRAPHQL_REQUESTS__ ?? new Map()).values()]
      .sort((left, right) => right.count - left.count)
      .map((entry) => ({
        count: entry.count,
        duplicates: entry.duplicateCount,
        operation: entry.operationName,
        route: entry.route,
        trigger: entry.trigger,
        variables: entry.variablesFingerprint
      }));

    console.table(rows);
  };

  return window.__HEY_GRAPHQL_REQUESTS__;
};

export const requestCounterLink = new ApolloLink((operation, forward) => {
  if (!import.meta.env.DEV || typeof window === "undefined") {
    return forward(operation);
  }

  const now = performance.now();
  const operationName = operation.operationName || "AnonymousOperation";
  const route = window.location.pathname;
  const trigger = inferTrigger(operation);
  const variablesFingerprint = stableStringify(operation.variables);
  const key = `${operationName}\0${route}\0${trigger}\0${variablesFingerprint}`;
  const store = ensureRequestStore();
  const existing = store.get(key);

  if (existing) {
    const isDuplicate = now - existing.lastSeenAt <= DUPLICATE_WINDOW_MS;
    existing.count += 1;
    existing.duplicateCount += isDuplicate ? 1 : 0;
    existing.lastSeenAt = now;
  } else {
    store.set(key, {
      count: 1,
      duplicateCount: 0,
      firstSeenAt: now,
      lastSeenAt: now,
      operationName,
      route,
      trigger,
      variablesFingerprint
    });
  }

  return forward(operation);
});

export default requestCounterLink;
