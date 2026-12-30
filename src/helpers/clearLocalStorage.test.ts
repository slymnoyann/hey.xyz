import { afterEach, describe, expect, it, vi } from "vitest";
import { Localstorage } from "@/data/storage";
import clearLocalStorage, {
  STOCK_PNL_STORAGE_PREFIX
} from "@/helpers/clearLocalStorage";

afterEach(() => vi.unstubAllGlobals());

describe("clearLocalStorage", () => {
  it("leaves nothing of the account behind, and only that", () => {
    const store: Record<string, unknown> = {
      [`${STOCK_PNL_STORAGE_PREFIX}0x1`]: "books",
      [`${STOCK_PNL_STORAGE_PREFIX}0x2`]: "books",
      [Localstorage.AuthStore]: "tokens",
      [Localstorage.SearchStore]: "searches",
      [Localstorage.StockWallet]: "wallet",
      other: "kept"
    };
    // Not enumerable, as on the real object: its keys are what is stored.
    Object.defineProperty(store, "removeItem", {
      value: (key: string) => {
        delete store[key];
      }
    });
    vi.stubGlobal("localStorage", store);

    clearLocalStorage();

    expect(Object.keys(store).sort()).toEqual(
      [Localstorage.SearchStore, "other"].sort()
    );
  });
});
