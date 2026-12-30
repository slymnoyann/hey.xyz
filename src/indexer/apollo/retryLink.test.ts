import { describe, expect, it } from "vitest";
import { shouldRetryApolloRequest } from "./retryLink";

describe("shouldRetryApolloRequest", () => {
  it("does not retry empty errors", () => {
    expect(shouldRetryApolloRequest(null)).toBe(false);
    expect(shouldRetryApolloRequest(undefined)).toBe(false);
  });

  it("does not retry gateway and rate-limit statuses", () => {
    expect(shouldRetryApolloRequest({ statusCode: 429 })).toBe(false);
    expect(shouldRetryApolloRequest({ statusCode: 502 })).toBe(false);
    expect(shouldRetryApolloRequest({ statusCode: 503 })).toBe(false);
    expect(shouldRetryApolloRequest({ statusCode: 504 })).toBe(false);
    expect(
      shouldRetryApolloRequest({ networkError: { statusCode: 504 } })
    ).toBe(false);
  });

  it("does not retry CORS-masked fetch failures", () => {
    expect(shouldRetryApolloRequest(new TypeError("Failed to fetch"))).toBe(
      false
    );
    expect(shouldRetryApolloRequest(new Error("Network request failed"))).toBe(
      false
    );
  });

  it("retries other request errors once the link allows it", () => {
    expect(shouldRetryApolloRequest({ statusCode: 500 })).toBe(true);
    expect(shouldRetryApolloRequest(new Error("GraphQL timeout"))).toBe(true);
  });
});
