import { QueryClient } from "@tanstack/react-query";

/** Shared React Query client for Providers and non-React warm/prefetch helpers. */
export const appQueryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } }
});
