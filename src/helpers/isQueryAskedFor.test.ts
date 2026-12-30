import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { isQueryAskedFor } from "@/helpers/isQueryAskedFor";

const queryKey = ["suggestions", "anonymous"];

describe("isQueryAskedFor", () => {
  it("is false for a query nobody asked for", () => {
    expect(isQueryAskedFor(new QueryClient(), queryKey)).toBe(false);
  });

  it("is false for a component that still waits to ask", () => {
    const queryClient = new QueryClient();
    new QueryObserver(queryClient, {
      enabled: false,
      queryFn: async () => [],
      queryKey
    });

    expect(queryClient.getQueryState(queryKey)).toBeDefined();
    expect(isQueryAskedFor(queryClient, queryKey)).toBe(false);
  });

  it("is true while the answer is on its way and after it came", async () => {
    const queryClient = new QueryClient();
    const warm = queryClient.prefetchQuery({
      queryFn: async () => [],
      queryKey
    });

    expect(isQueryAskedFor(queryClient, queryKey)).toBe(true);
    await warm;
    expect(isQueryAskedFor(queryClient, queryKey)).toBe(true);
  });

  it("is false after a failed request, so the caller asks again", async () => {
    const queryClient = new QueryClient();
    await queryClient.prefetchQuery({
      queryFn: async () => {
        throw new Error("offline");
      },
      queryKey,
      retry: false
    });

    expect(isQueryAskedFor(queryClient, queryKey)).toBe(false);
  });
});
