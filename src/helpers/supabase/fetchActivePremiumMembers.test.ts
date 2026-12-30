import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PremiumTier } from "@/data/premium";
import {
  fetchActivePremiumMemberAddressSet,
  fetchAllActivePremiumMembers,
  fetchAllPremiumMembersByTier,
  resetActivePremiumMembersCacheForTests
} from "@/helpers/supabase/fetchActivePremiumMembers";

const SUPABASE_URL = "https://project.supabase.co";
const ANON_KEY = "anon-key";

/** Mirrors the module's page size, so pagination can be asserted exactly. */
const PAGE_SIZE = 1000;

const row = (address: string, tier: number) => ({ address, tier });

interface StubOptions {
  /** Row count the host claims to hold, reported in `content-range`. */
  total: number;
  /** Rows per request, by index. Defaults to full pages. */
  rowsForPage?: (page: number, requested: number) => unknown[];
  /** Page index to answer with a failure status. */
  failPage?: number;
  /** Page index whose request rejects. */
  throwPage?: number;
}

/**
 * A host that honours `Range` the way PostgREST does, so the test exercises the
 * real pagination loop rather than a single response.
 */
const stubFetch = ({
  failPage,
  rowsForPage,
  throwPage,
  total
}: StubOptions) => {
  const fetchMock = vi.fn(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      const range = headers.get("Range") ?? headers.get("range") ?? "0-0";
      const [from] = range.split("-").map((value) => Number(value));
      const page = Math.floor(from / PAGE_SIZE);
      const requested = Math.min(PAGE_SIZE, Math.max(0, total - from));

      if (page === throwPage) {
        throw new Error("network down");
      }

      if (page === failPage) {
        return new Response(JSON.stringify({ message: "nope" }), {
          headers: { "Content-Type": "application/json" },
          status: 500
        });
      }

      const rows = rowsForPage
        ? rowsForPage(page, requested)
        : Array.from({ length: requested }, (_, index) =>
            row(`0x${from + index}`, PremiumTier.BASIC)
          );

      return new Response(JSON.stringify(rows), {
        headers: {
          "Content-Range": `${from}-${from + Math.max(0, rows.length - 1)}/${total}`,
          "Content-Type": "application/json"
        },
        status: 200
      });
    }
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

/** The `Range` headers of every request, in order. */
const readRanges = (fetchMock: ReturnType<typeof stubFetch>): string[] =>
  fetchMock.mock.calls.map(([, init]) => {
    const headers = new Headers((init as RequestInit | undefined)?.headers);

    return headers.get("Range") ?? headers.get("range") ?? "";
  });

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", SUPABASE_URL);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", ANON_KEY);
});

afterEach(() => {
  resetActivePremiumMembersCacheForTests();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// These cases cover the table walk, which runs when the shared file is absent.
vi.mock("@/helpers/sharedLists", () => ({
  readSharedLists: async () => null
}));

describe("fetchAllActivePremiumMembers", () => {
  it("shares one network walk across concurrent callers", async () => {
    const fetchMock = stubFetch({ total: 12 });

    const [a, b, c] = await Promise.all([
      fetchAllActivePremiumMembers(),
      fetchActivePremiumMemberAddressSet(),
      fetchAllActivePremiumMembers()
    ]);

    expect(a).toHaveLength(12);
    expect(c).toEqual(a);
    expect(b.addresses.size).toBe(12);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  /**
   * The regression this module exists for. A `limit` query would answer the
   * first page and stop, dropping every member past it; walking the range is
   * what makes the list the whole population.
   */
  it("walks every page instead of stopping at the first response", async () => {
    const fetchMock = stubFetch({ total: 2690 });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(2690);
    expect(readRanges(fetchMock)).toEqual(["0-999", "1000-1999", "2000-2999"]);
  });

  /** The population has to grow without a code change. */
  it("reads the pages after the first one in parallel", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const base = stubFetch({ total: 5230 });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 5));
        try {
          return await base(input, init);
        } finally {
          inFlight -= 1;
        }
      })
    );

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(5230);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(maxInFlight).toBeLessThanOrEqual(4);
  });

  it("covers a member base larger than any single response", async () => {
    const fetchMock = stubFetch({ total: 4200 });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(4200);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("stops after one short page rather than asking again", async () => {
    const fetchMock = stubFetch({
      rowsForPage: (page, requested) =>
        page === 0
          ? Array.from({ length: requested }, (_, index) =>
              row(`0x${index}`, PremiumTier.PRO)
            )
          : [],
      total: 12
    });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(12);
    expect(readRanges(fetchMock)).toEqual(["0-999"]);
  });

  it("asks for every paid tier rather than one", async () => {
    const fetchMock = stubFetch({ total: 1 });

    await fetchAllActivePremiumMembers();

    const requested = new URLSearchParams(
      String(fetchMock.mock.calls[0]?.[0] ?? "").split("?")[1]
    );

    expect(requested.get("tier")).toBe(`gte.${PremiumTier.BASIC}`);
    // A `limit` would truncate the population; the slice must come from `Range`.
    expect(requested.get("limit")).toBeNull();
  });

  it("drops a row the client cannot label", async () => {
    stubFetch({
      rowsForPage: () => [
        row("0xBasic", PremiumTier.BASIC),
        row("0xNone", PremiumTier.NONE),
        row("0xUnknown", 99),
        { tier: PremiumTier.PRO }
      ],
      total: 4
    });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows.map((member) => member.address)).toEqual(["0xBasic"]);
  });
});

describe("fetchAllPremiumMembersByTier", () => {
  it("asks for one tier and paginates it the same way", async () => {
    const fetchMock = stubFetch({
      rowsForPage: (_page, requested) =>
        Array.from({ length: requested }, (_, index) =>
          row(`0x${index}`, PremiumTier.ENTERPRISE)
        ),
      total: 1500
    });

    const rows = await fetchAllPremiumMembersByTier(PremiumTier.ENTERPRISE);

    const requested = new URLSearchParams(
      String(fetchMock.mock.calls[0]?.[0] ?? "").split("?")[1]
    );

    expect(rows).toHaveLength(1500);
    expect(requested.get("tier")).toBe(`eq.${PremiumTier.ENTERPRISE}`);
    expect(readRanges(fetchMock)).toEqual(["0-999", "1000-1999"]);
  });
});

describe("partial reads", () => {
  /**
   * A later page failing must not throw away the pages already read: the caller
   * turns these rows into suggestions, and a partial list beats an empty one.
   */
  it("keeps the pages already read when a later page fails", async () => {
    const fetchMock = stubFetch({ failPage: 1, total: 2690 });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(1000);
    // Pages after the first are read together once the total is known, so
    // page 2 is already in flight when page 1 fails; its rows are not kept.
    expect(readRanges(fetchMock)).toEqual(["0-999", "1000-1999", "2000-2999"]);
  });

  it("keeps the pages already read when a later request throws", async () => {
    stubFetch({ throwPage: 2, total: 2690 });

    const rows = await fetchAllActivePremiumMembers();

    expect(rows).toHaveLength(2000);
  });

  /** `ok:false` is what says the set may be short, and it disables the gate. */
  it("reports an incomplete read as not ok", async () => {
    stubFetch({ failPage: 1, total: 2690 });

    await expect(fetchActivePremiumMemberAddressSet()).resolves.toEqual({
      addresses: new Set<string>(),
      ok: false
    });
  });

  it("builds a lowercase address set from a complete read", async () => {
    stubFetch({
      rowsForPage: () => [
        row("0xAAA", PremiumTier.PRO),
        row("0xBBB", PremiumTier.BASIC)
      ],
      total: 2
    });

    const result = await fetchActivePremiumMemberAddressSet();

    expect(result.ok).toBe(true);
    expect([...result.addresses].sort()).toEqual(["0xaaa", "0xbbb"]);
  });
});

describe("without configuration", () => {
  it("returns nothing and does not call the host", async () => {
    vi.unstubAllEnvs();
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    const fetchMock = stubFetch({ total: 0 });

    await expect(fetchAllActivePremiumMembers()).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
