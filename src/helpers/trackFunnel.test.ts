import { afterEach, describe, expect, it, vi } from "vitest";
import { failureReason, trackFunnel } from "@/helpers/trackFunnel";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("failureReason", () => {
  it.each([
    ["User rejected the request.", "rejected"],
    ["Insufficient balance in 0x1234", "balance"],
    ["Request timed out", "timeout"],
    ["Failed to fetch", "network"],
    ["Something went wrong", "other"]
  ])("puts %s in the %s bucket", (message, reason) => {
    expect(failureReason(new Error(message))).toBe(reason);
  });

  it("accepts a missing error", () => {
    expect(failureReason(undefined)).toBe("other");
  });
});

describe("trackFunnel", () => {
  it("sends the event with its parameters", () => {
    const track = vi.fn();
    vi.stubGlobal("umami", { track });
    trackFunnel("open_signup", { surface: "sidebar" });
    expect(track).toHaveBeenCalledWith("open_signup", { surface: "sidebar" });
  });

  it("never throws into the step it measures", () => {
    vi.stubGlobal("umami", {
      track: () => {
        throw new Error("blocked");
      }
    });
    expect(() => trackFunnel("signup_step", { step: "choose" })).not.toThrow();
  });
});
