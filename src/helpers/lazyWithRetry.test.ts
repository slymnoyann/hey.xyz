import { describe, expect, it, vi } from "vitest";
import { optionalImport, retryingImport } from "@/helpers/lazyWithRetry";

const staleError = () =>
  new TypeError(
    "Failed to fetch dynamically imported module: /src/components/Composer/ModalComposer.tsx"
  );

describe("retryingImport", () => {
  it("returns the first successful result without retrying", async () => {
    const factory = vi.fn(async () => "module");

    await expect(retryingImport(factory, { delayMs: 0 })).resolves.toBe(
      "module"
    );
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it("recovers when the second attempt succeeds", async () => {
    const factory = vi
      .fn()
      .mockRejectedValueOnce(staleError())
      .mockResolvedValue("module");

    await expect(
      retryingImport(factory, { delayMs: 0, retries: 1 })
    ).resolves.toBe("module");
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it("rethrows the last error once retries are exhausted", async () => {
    const error = staleError();
    const factory = vi.fn().mockRejectedValue(error);

    await expect(
      retryingImport(factory, { delayMs: 0, retries: 2 })
    ).rejects.toBe(error);
    expect(factory).toHaveBeenCalledTimes(3);
  });

  it("does not retry when retries is 0", async () => {
    const factory = vi.fn().mockRejectedValue(staleError());

    await expect(
      retryingImport(factory, { delayMs: 0, retries: 0 })
    ).rejects.toBeInstanceOf(TypeError);
    expect(factory).toHaveBeenCalledTimes(1);
  });
});

describe("optionalImport", () => {
  it("returns the module when the chunk loads", async () => {
    const Component = () => null;
    const loaded = await optionalImport(async () => ({ default: Component }), {
      delayMs: 0
    });

    expect(loaded.default).toBe(Component);
  });

  it("renders nothing instead of rejecting when the chunk never loads", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const factory = vi.fn(async () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });

    const loaded = await optionalImport(factory, { delayMs: 0, retries: 1 });

    expect(factory).toHaveBeenCalledTimes(2);
    expect(loaded.default({})).toBeNull();
    warn.mockRestore();
  });
});
