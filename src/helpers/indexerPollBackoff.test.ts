import { describe, expect, it, vi } from "vitest";
import { indexerNetworkBackoffMs } from "@/helpers/indexerPollBackoff";

describe("indexerNetworkBackoffMs", () => {
  it("grows from 1s to 8s and stays under 15s", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    expect(indexerNetworkBackoffMs(0)).toBe(1000);
    expect(indexerNetworkBackoffMs(1)).toBe(2000);
    expect(indexerNetworkBackoffMs(2)).toBe(4000);
    expect(indexerNetworkBackoffMs(3)).toBe(8000);
    expect(indexerNetworkBackoffMs(6)).toBe(8000);

    vi.restoreAllMocks();
  });

  it("adds jitter without passing the cap", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);

    expect(indexerNetworkBackoffMs(3)).toBeLessThanOrEqual(15_000);
    expect(indexerNetworkBackoffMs(3)).toBeGreaterThan(8000);

    vi.restoreAllMocks();
  });
});
