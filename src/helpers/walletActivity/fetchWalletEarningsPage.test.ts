import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import { fetchWalletEarningsPage } from "@/helpers/walletActivity/fetchWalletEarningsPage";

const ACCOUNT = "0x00000000000000000000000000000000000000aa";
const PAGE = 1000;

const row = (index: number) => ({
  callType: "call",
  from: CONTRACTS.socialPaymentPostRule,
  index: "0",
  isError: "0",
  timeStamp: String(1_798_300_000 - index),
  to: ACCOUNT,
  transactionHash: `0x${index.toString(16)}`,
  value: "45000000000000000"
});

const DAY = 86_400;

const answerWith = (count: number) => {
  const pages: number[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const query = new URL(url).searchParams;

      if (query.get("action") === "getblocknobytime") {
        return Response.json({
          result: { blockNumber: query.get("timestamp") },
          status: "1"
        });
      }

      const page = Number(query.get("page"));
      pages.push(page);
      const from = (page - 1) * PAGE;
      const result = Array.from(
        { length: Math.max(0, Math.min(PAGE, count - from)) },
        (_, index) => row(from + index)
      );

      return Response.json({ result, status: result.length ? "1" : "0" });
    })
  );

  return pages;
};

afterEach(() => vi.unstubAllGlobals());

describe("fetchWalletEarningsPage", () => {
  it("reads a quiet week in one go", async () => {
    const pages = answerWith(3);
    const { items, nextCursor } = await fetchWalletEarningsPage(ACCOUNT, null);

    expect(items).toHaveLength(3);
    expect(nextCursor?.isEmpty).toBe(false);
    expect(pages).toEqual([1]);
  });

  it("goes on past the explorer's limit until the week is whole", async () => {
    const pages = answerWith(2350);
    const { items } = await fetchWalletEarningsPage(ACCOUNT, null);

    expect(items).toHaveLength(2350);
    expect(pages).toEqual([1, 2, 3]);
  });

  it("goes back through empty time in ever larger steps", async () => {
    answerWith(0);
    const spans: number[] = [];
    let cursor = null;

    for (let step = 0; step < 4; step++) {
      const page = await fetchWalletEarningsPage(ACCOUNT, cursor);

      expect(page.items).toEqual([]);
      cursor = page.nextCursor;
      spans.push((cursor?.spanSeconds ?? 0) / DAY);
    }

    expect(spans).toEqual([7, 14, 28, 56]);
  });

  it("goes on week by week once there are payments again", async () => {
    answerWith(2);
    const page = await fetchWalletEarningsPage(ACCOUNT, {
      endBlock: 900_000_000,
      isEmpty: false,
      spanSeconds: 56 * DAY,
      startBlock: 890_000_000,
      startBlockTimestamp: 1_790_000_000
    });

    expect(page.nextCursor?.spanSeconds).toBe(7 * DAY);
    expect(page.nextCursor?.endBlock).toBe(889_999_999);
  });

  it("ends at the beginning of the chain", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          url.includes("getblocknobytime")
            ? { result: {}, status: "0" }
            : { result: [], status: "0" }
        )
      )
    );

    const page = await fetchWalletEarningsPage(ACCOUNT, {
      endBlock: 90,
      isEmpty: true,
      spanSeconds: 7 * DAY,
      startBlock: 50,
      startBlockTimestamp: 1_740_000_000
    });

    expect(page).toEqual({ items: [], nextCursor: null });
  });
});
