import type { ApolloLink } from "@apollo/client";
import { ApolloClient, from } from "@apollo/client";
import cache, { createCache } from "./cache";
import { earlyPostLink } from "./earlyPostLink";
import { heldPostActionsLink } from "./heldPostActionsLink";
import httpLink from "./httpLink";
import { cachePersistLink } from "./persistCache";
import { postActionFreshnessLink } from "./postActionFreshnessLink";
import requestCounterLink from "./requestCounterLink";
import retryLink from "./retryLink";
import { signlessSetupLink } from "./signlessSetupLink";

const getLinks = (authLink?: ApolloLink): ApolloLink[] => [
  ...(import.meta.env.DEV ? [requestCounterLink] : []),
  ...(authLink ? [authLink, signlessSetupLink] : []),
  retryLink,
  heldPostActionsLink,
  postActionFreshnessLink,
  cachePersistLink,
  earlyPostLink,
  httpLink
];

/**
 * A client for one server render: its own cache, no session, no persistence,
 * `ssrMode` so watch queries resolve once instead of polling.
 */
export const createServerApolloClient = () =>
  new ApolloClient({
    cache: createCache(),
    link: from([retryLink, httpLink]),
    ssrMode: true
  });

export const createApolloClient = (authLink?: ApolloLink) =>
  new ApolloClient({
    cache,
    defaultOptions: {
      watchQuery: {
        // Avoid background refetches while tabs regain focus (keeps All posts stable until manual refresh / navigation).
        refetchOnWindowFocus: false
      } as Record<string, unknown>
    },
    devtools: {
      enabled: import.meta.env.DEV
    },
    link: from(getLinks(authLink))
  });

const apolloClient = createApolloClient();

export default apolloClient;
