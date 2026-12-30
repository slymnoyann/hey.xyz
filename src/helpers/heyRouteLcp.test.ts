import { afterEach, describe, expect, it } from "vitest";
import {
  getHeyRouteLcpGeneration,
  isHeyRouteLcpSettled,
  markHeyRouteLcpSettled,
  resetHeyRouteLcpSettled,
  subscribeHeyRouteLcpSettled
} from "@/helpers/heyRouteLcp";

describe("heyRouteLcp", () => {
  afterEach(() => {
    resetHeyRouteLcpSettled();
  });

  it("starts unset after reset and settles once", () => {
    resetHeyRouteLcpSettled();
    expect(isHeyRouteLcpSettled()).toBe(false);
    markHeyRouteLcpSettled();
    expect(isHeyRouteLcpSettled()).toBe(true);
    markHeyRouteLcpSettled();
    expect(isHeyRouteLcpSettled()).toBe(true);
  });

  it("notifies subscribers on settle", () => {
    resetHeyRouteLcpSettled();
    let calls = 0;
    const unsubscribe = subscribeHeyRouteLcpSettled(() => {
      calls += 1;
    });
    markHeyRouteLcpSettled();
    expect(calls).toBeGreaterThan(0);
    unsubscribe();
  });

  it("bumps generation on reset so keep-alive media can re-report", () => {
    const before = getHeyRouteLcpGeneration();
    markHeyRouteLcpSettled();
    resetHeyRouteLcpSettled();
    expect(isHeyRouteLcpSettled()).toBe(false);
    expect(getHeyRouteLcpGeneration()).toBeGreaterThan(before);
  });
});
