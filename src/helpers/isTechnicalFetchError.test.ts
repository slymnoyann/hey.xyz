import { describe, expect, it } from "vitest";
import {
  getErrorMessageText,
  isTechnicalFetchError
} from "@/helpers/isTechnicalFetchError";

describe("isTechnicalFetchError", () => {
  it("treats empty messages as technical", () => {
    expect(isTechnicalFetchError("")).toBe(true);
    expect(isTechnicalFetchError("   ")).toBe(true);
  });

  it("matches browser and gateway fetch failures", () => {
    expect(isTechnicalFetchError("Failed to fetch")).toBe(true);
    expect(isTechnicalFetchError("Network request failed")).toBe(true);
    expect(isTechnicalFetchError("Gateway Timeout")).toBe(true);
    expect(isTechnicalFetchError("net::ERR_FAILED")).toBe(true);
  });

  it("leaves human-readable API errors alone", () => {
    expect(isTechnicalFetchError("Something went wrong!")).toBe(false);
    expect(isTechnicalFetchError("Please sign in your wallet.")).toBe(false);
  });
});

describe("getErrorMessageText", () => {
  it("prefers the top-level message", () => {
    expect(
      getErrorMessageText({
        message: "Failed to fetch",
        networkError: { message: "NetworkError" }
      })
    ).toBe("Failed to fetch");
  });

  it("falls back to the network error message", () => {
    expect(
      getErrorMessageText({
        networkError: { message: "Load failed" }
      })
    ).toBe("Load failed");
  });
});
