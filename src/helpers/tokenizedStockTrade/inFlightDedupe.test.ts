import { describe, expect, it, vi } from "vitest";
import {
  clearInFlightDedupe,
  coalesceInFlight
} from "@/helpers/tokenizedStockTrade/inFlightDedupe";

describe("coalesceInFlight", () => {
  it("shares one promise for concurrent identical keys", async () => {
    clearInFlightDedupe();
    let runs = 0;

    const run = () =>
      coalesceInFlight("k", async () => {
        runs += 1;
        await Promise.resolve();
        return runs;
      });

    const [a, b] = await Promise.all([run(), run()]);

    expect(a).toBe(1);
    expect(b).toBe(1);
    expect(runs).toBe(1);
  });

  it("allows a fresh run after the first settles", async () => {
    clearInFlightDedupe();
    const spy = vi.fn(async () => "ok");

    await coalesceInFlight("again", spy);
    await coalesceInFlight("again", spy);

    expect(spy).toHaveBeenCalledTimes(2);
  });
});
