import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Localstorage } from "@/data/storage";
import { appQueryClient } from "@/helpers/appQueryClient";
import { resetRouteDataCache } from "@/helpers/navigation/routeDataCache";
import {
  prefetchRouteDataForPath,
  resetRouteDataPrefetch
} from "@/helpers/navigation/routeDataPrefetch";
import { accountStore } from "@/store/persisted/useAccountStore";

const getSupabaseConfigMock = vi.fn();
const fetchPinnedMock = vi.fn(async () => []);
const EMPTY_PLAN = { followed: [], members: [] };
const fetchPremiumMock = vi.fn(async () => EMPTY_PLAN);

vi.mock("@/helpers/supabase/getSupabaseConfig", () => ({
  getSupabaseConfig: () => getSupabaseConfigMock()
}));

vi.mock("@/helpers/fetchConnectPinnedAccounts", () => ({
  fetchConnectPinnedAccounts: () => fetchPinnedMock()
}));

vi.mock("@/helpers/fetchConnectPremiumAccounts", () => ({
  fetchConnectPremiumTier: () => fetchPremiumMock()
}));

const requestedUrls = (fetchMock: ReturnType<typeof vi.fn>): string[] =>
  fetchMock.mock.calls.map((call) => String(call[0]));

describe("prefetchRouteDataForPath", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    appQueryClient.clear();
    resetRouteDataCache();
    resetRouteDataPrefetch();
    getSupabaseConfigMock.mockReturnValue({
      anonKey: "anon",
      url: "https://supabase.test"
    });
    fetchMock = vi.fn(async () => ({
      headers: { get: () => null },
      json: async () => [],
      ok: true
    }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    accountStore.setState({ currentAccount: undefined });
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("starts the leaderboard first page and stats on intent", async () => {
    prefetchRouteDataForPath("/leaderboard");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const urls = requestedUrls(fetchMock);
    expect(urls.some((url) => url.includes("/rest/v1/leaderboard?"))).toBe(
      true
    );
    expect(urls.some((url) => url.includes("get_leaderboard_stats"))).toBe(
      true
    );
  });

  it("ignores query strings and nested paths", async () => {
    prefetchRouteDataForPath("/leaderboard?tab=30d");

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("does not repeat the warm inside the freshness window", async () => {
    prefetchRouteDataForPath("/leaderboard");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    prefetchRouteDataForPath("/leaderboard");
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks for the Connect list under the keys the page reads", async () => {
    prefetchRouteDataForPath("/connect");

    await vi.waitFor(() => {
      expect(
        appQueryClient.getQueryData(["connectPremiumAccounts", "anonymous"])
      ).toEqual({ pageParams: [0], pages: [EMPTY_PLAN] });
      expect(appQueryClient.getQueryData(["connectPinnedAccounts"])).toEqual(
        []
      );
    });
  });

  it("asks for people to follow before a search that has no words yet", async () => {
    prefetchRouteDataForPath("/search?q=lens");
    prefetchRouteDataForPath("/search?type=groups");
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(fetchPremiumMock).not.toHaveBeenCalled();

    prefetchRouteDataForPath("/search");
    await vi.waitFor(() =>
      expect(
        appQueryClient.getQueryData(["connectPremiumAccounts", "anonymous"])
      ).toEqual({ pageParams: [0], pages: [EMPTY_PLAN] })
    );
    expect(fetchPinnedMock).toHaveBeenCalledTimes(1);
    expect(fetchPremiumMock).toHaveBeenCalledTimes(1);
  });

  it("stays quiet for routes whose first read depends on the viewer", async () => {
    prefetchRouteDataForPath("/analytics");
    prefetchRouteDataForPath("/notifications");
    prefetchRouteDataForPath("/bookmarks");
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("warms the stock catalog without Supabase", async () => {
    getSupabaseConfigMock.mockReturnValue(null);

    prefetchRouteDataForPath("/stock");
    // For this very request: on a busy machine a late one from the test before
    // can be the first to be seen.
    await vi.waitFor(() =>
      expect(
        requestedUrls(fetchMock).some((url) =>
          url.endsWith("/stocks?catalog=1")
        )
      ).toBe(true)
    );
  });

  it("asks for the first figure of a stock page beside the catalog", async () => {
    const charts = () =>
      requestedUrls(fetchMock).filter((url) => url.includes("symbol="));

    prefetchRouteDataForPath("/stock");
    await vi.waitFor(() => expect(charts()).toHaveLength(1));
    expect(charts()[0]).toMatch(/symbol=NVDAc&range=5Y$/);

    fetchMock.mockClear();
    prefetchRouteDataForPath("/stock/$TSLAc");
    await vi.waitFor(() => expect(charts()).toHaveLength(2));
    expect(charts().map((url) => url.split("?")[1])).toEqual([
      "symbol=TSLAc&range=1M",
      "symbol=TSLAc&range=5Y"
    ]);
  });

  it("asks a known holder's list for no figure of its own", async () => {
    const owner = "0xAbC0000000000000000000000000000000000001";
    accountStore.setState({ currentAccount: { owner } as never });
    const wallet = JSON.stringify({
      held: { "0xb2": ["1n", 8] },
      isWhole: true,
      owner: owner.toLowerCase(),
      savedAt: Date.now()
    });
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) =>
          key === Localstorage.StockWallet ? wallet : null
      }
    });

    prefetchRouteDataForPath("/stock");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(
      requestedUrls(fetchMock).some((url) => url.includes("symbol="))
    ).toBe(false);
  });

  it("skips warming without Supabase configuration", async () => {
    getSupabaseConfigMock.mockReturnValue(null);

    prefetchRouteDataForPath("/leaderboard");
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
