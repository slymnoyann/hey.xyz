import { beforeEach, describe, expect, it, vi } from "vitest";

const toastError = vi.fn();

vi.mock("sonner", () => ({ toast: { error: toastError } }));
vi.mock("@/i18n/getStoredTranslator", () => ({
  getStoredTranslator: () => (key: string) => `t:${key}`
}));
vi.mock("@/helpers/registerStaleAssetReload", () => ({
  recoverFromStaleAsset: vi.fn()
}));

const { default: errorToast } = await import("./errorToast");
const { requestSignlessSetup, setSignlessReadiness, settleSignlessSetup } =
  await import("./signless/signlessSetupPrompt");
const { withToast } = await import("./lazyToast");

/** Toasts load lazily and keep their order, so this one runs after them. */
const flushToasts = () =>
  new Promise<void>((resolve) => {
    withToast(() => resolve());
  });

describe("errorToast", () => {
  beforeEach(() => {
    toastError.mockClear();
  });

  it("opens silent posting repair instead of a toast when the key is missing", async () => {
    setSignlessReadiness({
      accountAddress: "0x0000000000000000000000000000000000000abc",
      canEnable: true,
      isReady: true,
      isRepair: false
    });

    errorToast(
      new Error(
        "Silent posting session key is missing. Complete setup to continue."
      )
    );

    await flushToasts();
    expect(toastError).not.toHaveBeenCalled();
    // The dialog is already open: asking again joins it, and closing it
    // settles that same request.
    const open = requestSignlessSetup();
    settleSignlessSetup("dismissed");
    await expect(open).resolves.toBe("dismissed");
    setSignlessReadiness({ canEnable: false, isReady: null, isRepair: false });
  });

  it("still explains the failure when the reader cannot repair it here", async () => {
    setSignlessReadiness({ canEnable: false, isReady: null, isRepair: false });

    errorToast(
      new Error(
        "Silent posting session key is missing. Complete setup to continue."
      )
    );

    await flushToasts();
    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it("stays quiet when the wallet prompt was declined", async () => {
    errorToast({ code: 4001, message: "User rejected the request." });
    errorToast(new Error("User denied transaction signature"));

    await flushToasts();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("replaces a technical message with friendly copy", async () => {
    errorToast(
      new Error(
        "execution reverted: 0x08c379a0000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000"
      )
    );

    await flushToasts();
    expect(toastError).toHaveBeenCalledTimes(1);
    const [text, options] = toastError.mock.calls[0];
    expect(text).toBe("t:common.errors.somethingWentWrong");
    expect(options).toMatchObject({ id: "error" });
  });

  it("shares one toast id so repeated failures do not stack", async () => {
    errorToast(new Error("Wallet not connected"));
    errorToast(new Error("Wallet not connected"));

    await flushToasts();
    const ids = toastError.mock.calls.map(([, options]) => options?.id);
    expect(ids).toEqual(["error", "error"]);
  });

  it("ignores an empty error", async () => {
    errorToast(undefined);
    errorToast({});

    await flushToasts();
    expect(toastError).not.toHaveBeenCalled();
  });
});
