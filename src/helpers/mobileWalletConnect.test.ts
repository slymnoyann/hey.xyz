import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildWalletRequestUrl,
  resolveWalletRedirect,
  setUpMobileWalletConnect
} from "@/helpers/mobileWalletConnect";
import useWalletRequestStore from "@/store/non-persisted/wallet/useWalletRequestStore";

const SDK_KEY = "WALLETCONNECT_DEEPLINK_CHOICE";

const setUp = () => {
  const listeners: Record<string, (arg: never) => void> = {};
  const items = new Map<string, string>([
    [SDK_KEY, JSON.stringify({ href: "metamask://", name: "MetaMask" })]
  ]);
  const open = vi.fn();
  const restartTransport = vi.fn(async () => {});
  const document = {
    addEventListener: (type: string, listener: () => void) => {
      listeners[type] = listener;
    },
    visibilityState: "visible"
  };
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    removeItem: (key: string) => items.delete(key),
    setItem: (key: string, value: string) => items.set(key, value)
  });
  vi.stubGlobal("window", { open });
  vi.stubGlobal("document", document);

  let answer: (value: unknown) => void = () => {};
  const send = vi.fn(
    (_args: { method: string }) =>
      new Promise<unknown>((resolve) => {
        answer = resolve;
      })
  );
  const provider = {
    request: send as (args: { method: string }) => Promise<unknown>,
    signer: {
      client: {
        core: { relayer: { restartTransport } },
        events: {
          on: (event: string, listener: (arg: never) => void) => {
            listeners[event] = listener;
          }
        }
      }
    }
  };
  setUpMobileWalletConnect(provider, { isConnecting: () => false });

  return {
    answer: (value: unknown) => answer(value),
    document,
    items,
    listeners,
    open,
    provider,
    restartTransport,
    sent: (method: string) =>
      listeners.session_request_sent({
        id: 7,
        request: { method },
        topic: "abc"
      } as never)
  };
};

describe("mobileWalletConnect", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useWalletRequestStore.setState({ request: null });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("opens the wallet only after the request was sent", async () => {
    const test = setUp();
    const result = test.provider.request({ method: "personal_sign" });

    expect(test.items.has(SDK_KEY)).toBe(false);
    expect(test.open).not.toHaveBeenCalled();
    expect(useWalletRequestStore.getState().request?.openUrl).toBeNull();

    test.sent("personal_sign");
    expect(test.open).toHaveBeenCalledWith(
      "metamask://wc?requestId=7&sessionTopic=abc",
      "_self",
      "noreferrer noopener"
    );

    test.answer("0xsigned");
    await expect(result).resolves.toBe("0xsigned");
    expect(useWalletRequestStore.getState().request).toBeNull();
  });

  it("rejects as a user cancel", async () => {
    const test = setUp();
    const result = test.provider.request({ method: "personal_sign" });
    useWalletRequestStore.getState().request?.cancel();

    await expect(result).rejects.toMatchObject({ code: 4001 });
    test.sent("personal_sign");
    expect(test.open).not.toHaveBeenCalled();
  });

  it("does not show the sheet for reads", () => {
    const test = setUp();
    void test.provider.request({ method: "eth_chainId" });

    expect(useWalletRequestStore.getState().request).toBeNull();
  });

  it("reconnects on return while a request waits", () => {
    const test = setUp();
    void test.provider.request({ method: "personal_sign" });
    test.document.visibilityState = "hidden";
    test.listeners.visibilitychange(undefined as never);
    vi.advanceTimersByTime(5000);
    test.document.visibilityState = "visible";
    test.listeners.visibilitychange(undefined as never);

    expect(test.restartTransport).toHaveBeenCalledTimes(1);
  });

  it("builds wallet links", () => {
    expect(buildWalletRequestUrl("metamask://", 1, "t")).toBe(
      "metamask://wc?requestId=1&sessionTopic=t"
    );
    expect(buildWalletRequestUrl("https://metamask.app.link/", 1, "t")).toBe(
      "https://metamask.app.link/wc?requestId=1&sessionTopic=t"
    );
  });

  it("names a way back only where one works", () => {
    expect(resolveWalletRedirect("Linux; Android 14")).toBeDefined();
    expect(resolveWalletRedirect("iPhone CriOS/120")?.native).toBe(
      "googlechrome://"
    );
    expect(resolveWalletRedirect("iPhone Version/17 Safari")).toBeUndefined();
  });
});
