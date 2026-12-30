import { describe, expect, it, vi } from "vitest";

const translator = vi.fn((key: string) => `t:${key}`);

vi.mock("@/i18n/getStoredTranslator", () => ({
  getStoredTranslator: () => translator
}));

const { translateErrorMessage } = await import("./translateErrorMessage");

describe("translateErrorMessage", () => {
  it("maps known sentinels", () => {
    expect(translateErrorMessage("Wallet not connected")).toBe(
      "t:common.errors.walletNotConnected"
    );
  });

  it("maps a node gas shortfall to the wallet copy, not the Lens account copy", () => {
    expect(
      translateErrorMessage(
        "insufficient funds for gas + value. balance: 0, fee: 2630195337441852, value: 0"
      )
    ).toBe("t:post.feePipeline.gasBalanceRequired");
    expect(translateErrorMessage("insufficient funds for gas")).toBe(
      "t:post.feePipeline.gasBalanceRequired"
    );
  });

  it("maps the gas allowance error", () => {
    expect(translateErrorMessage("gas required exceeds allowance (1000)")).toBe(
      "t:post.feePipeline.gasBalanceRequired"
    );
  });

  it("leaves unknown plain sentences untouched", () => {
    expect(translateErrorMessage("That handle is already taken")).toBe(
      "That handle is already taken"
    );
  });

  it("replaces technical library errors with the generic message", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(translateErrorMessage("some brand new RPC failure")).toBe(
      "t:common.errors.somethingWentWrong"
    );
    expect(
      translateErrorMessage(
        "Execution reverted with reason: 0x8baa579f0000000000000000"
      )
    ).toBe("t:common.errors.somethingWentWrong");
    warn.mockRestore();
  });

  it("treats a receipt timeout as still processing", () => {
    expect(
      translateErrorMessage(
        'Timed out while waiting for transaction with hash "0xabc" to be confirmed.'
      )
    ).toBe("t:shared.post.stillProcessing");
  });

  it("maps backend database and server errors to a friendly temporary server message", () => {
    expect(
      translateErrorMessage(
        "Server error - PgError db error: ERROR: cannot execute UPDATE in a read-only transaction"
      )
    ).toBe("t:common.errors.temporaryServerError");
    expect(
      translateErrorMessage("Server error - PgError syntax error in tsquery")
    ).toBe("t:common.errors.temporaryServerError");
    expect(translateErrorMessage("503 Service Unavailable")).toBe(
      "t:common.errors.temporaryServerError"
    );
  });
});
