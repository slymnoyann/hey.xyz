import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";
import type { LifiToken } from "@/helpers/lifi/types";

const read = vi.fn();
const memory = new Map<string, string>();

vi.stubGlobal("localStorage", {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value)
});
vi.mock("@/helpers/bridge/tokenBalances", () => ({
  readBridgeTokenBalances: read
}));

const { writeCachedBridgeHoldings } = await import(
  "@/helpers/bridge/balanceCache"
);
const {
  heldAssets,
  networksInUse,
  readWalletHoldings,
  useWalletHoldingsStore
} = await import("@/helpers/bridge/walletHoldings");

const coin = (symbol: string, chainId = 1, priceUSD = "1"): LifiToken => ({
  address: `0x${symbol.toUpperCase()}`,
  chainId,
  coinKey: symbol,
  decimals: 0,
  logoURI: null,
  name: symbol,
  priceUSD,
  symbol
});
const ETH = coin("ETH");
const USDC = coin("USDC");
const DAI = coin("DAI");

/** What the networks say, by chain and symbol; anything else is zero there. */
let amounts: Record<string, bigint> = {};
const asked = () =>
  read.mock.calls.map(
    ([{ chainId, tokens }]) =>
      `${chainId}:${tokens.map(({ symbol }: LifiToken) => symbol).join("+")}`
  );

let owners = 0;
/** Every test has a wallet of its own, the store being one for all of them. */
const newWallet = (): `0x${string}` => {
  owners += 1;

  return `0xA${owners}`;
};
const state = () => useWalletHoldingsStore.getState();
const held = (chainId: number) =>
  Object.fromEntries(
    (state().networks.get(chainId)?.tokens ?? []).map((token) => [
      token.symbol,
      state().networks.get(chainId)?.balances.get(token.address.toLowerCase())
    ])
  );
const settle = () => vi.advanceTimersByTimeAsync(100);

// The code that speaks to the networks is loaded by the first question.
beforeAll(async () => {
  read.mockResolvedValue(new Map());
  await readWalletHoldings(newWallet(), [{ chainId: 1, tokens: [ETH] }]);
});

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  memory.clear();
  amounts = {};
  read.mockReset();
  read.mockImplementation(async ({ chainId, tokens }) =>
    Promise.resolve(
      new Map(
        tokens.map((token: LifiToken) => [
          token.address.toLowerCase(),
          amounts[`${chainId}:${token.symbol}`] ?? 0n
        ])
      )
    )
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe("readWalletHoldings", () => {
  it("asks every network and tells what is held there", async () => {
    amounts = { "1:USDC": 5n, "10:ETH": 2n };

    await readWalletHoldings(newWallet(), [
      { chainId: 1, tokens: [ETH, USDC] },
      { chainId: 10, tokens: [ETH] }
    ]);
    expect(state().networks.size).toBe(0);
    await settle();

    expect(held(1)).toEqual({ USDC: 5n });
    expect(held(10)).toEqual({ ETH: 2n });
    expect(state().networks.get(1)?.balances.get("0xeth")).toBe(0n);
    expect(state().networks.get(1)?.readAt).toBe(1_000_000);
  });

  it("asks a network it has just read only about what is new", async () => {
    const wallet = newWallet();

    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [ETH] }]);
    await settle();
    await readWalletHoldings(
      wallet,
      [{ chainId: 1, tokens: [ETH, USDC] }],
      5_000
    );
    await settle();
    await readWalletHoldings(
      wallet,
      [{ chainId: 1, tokens: [ETH, USDC] }],
      5_000
    );

    expect(asked()).toEqual(["1:ETH", "1:USDC"]);
  });

  it("asks again after a while, about all that is held as well", async () => {
    const wallet = newWallet();

    amounts = { "1:DAI": 9n };
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [DAI] }]);
    await settle();
    amounts = {};
    await vi.advanceTimersByTimeAsync(6_000);
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [ETH] }], 5_000);
    await settle();

    expect(asked()).toEqual(["1:DAI", "1:DAI+ETH"]);
    expect(held(1)).toEqual({});
  });

  it("does not ask twice about what is being asked", async () => {
    const wallet = newWallet();
    let answer: (balances: Map<string, bigint>) => void = () => undefined;

    read.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        })
    );
    void readWalletHoldings(wallet, [{ chainId: 1, tokens: [ETH, USDC] }]);
    let isCounted = false;
    const second = readWalletHoldings(wallet, [
      { chainId: 1, tokens: [ETH, USDC, DAI] }
    ]).then(() => {
      isCounted = true;
    });

    await settle();
    expect(asked()).toEqual(["1:ETH+USDC", "1:DAI"]);
    // What someone else asked for is part of the answer as well.
    expect(isCounted).toBe(false);
    answer(new Map([["0xeth", 1n]]));
    await second;
    expect(isCounted).toBe(true);
  });

  it("starts with what an earlier visit left, and says that it is old", async () => {
    const wallet = newWallet();

    writeCachedBridgeHoldings(
      wallet,
      new Map([
        [1, { at: 1_000, balances: new Map([["0xusdc", 7n]]), tokens: [USDC] }]
      ])
    );
    amounts = { "1:USDC": 8n };
    const reading = readWalletHoldings(wallet, [{ chainId: 1, tokens: [] }]);

    expect(held(1)).toEqual({ USDC: 7n });
    expect(state().networks.get(1)?.readAt).toBeNull();

    await reading;
    await settle();

    expect(held(1)).toEqual({ USDC: 8n });
    expect(state().networks.get(1)?.readAt).toBe(1_000_000);
  });

  it("keeps what was read for the next visit", async () => {
    const wallet = newWallet();

    amounts = { "1:USDC": 5n };
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [ETH, USDC] }]);
    await settle();
    // Someone else looks, and the first one comes back.
    await readWalletHoldings(newWallet(), []);
    void readWalletHoldings(wallet, []);

    expect(held(1)).toEqual({ USDC: 5n });
  });

  it("leaves a network that does not answer as it was", async () => {
    const wallet = newWallet();

    amounts = { "1:USDC": 5n };
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [USDC] }]);
    await settle();
    read.mockResolvedValueOnce(new Map());
    await vi.advanceTimersByTimeAsync(1_000);
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [USDC] }]);
    await settle();

    expect(held(1)).toEqual({ USDC: 5n });
    expect(state().networks.get(1)?.readAt).toBe(1_000_000);
  });

  it("gives up on one that takes too long", async () => {
    read.mockImplementationOnce(() => new Promise(() => undefined));
    let isDone = false;

    void readWalletHoldings(newWallet(), [{ chainId: 1, tokens: [ETH] }]).then(
      () => {
        isDone = true;
      }
    );
    await vi.advanceTimersByTimeAsync(7_000);
    expect(isDone).toBe(false);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(isDone).toBe(true);
  });

  it("does not let a late answer undo a newer one", async () => {
    const wallet = newWallet();
    let answer: (balances: Map<string, bigint>) => void = () => undefined;

    read.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        })
    );
    const late = readWalletHoldings(wallet, [{ chainId: 1, tokens: [ETH] }]);
    await vi.advanceTimersByTimeAsync(1_000);
    amounts = { "1:USDC": 3n };
    await readWalletHoldings(wallet, [{ chainId: 1, tokens: [USDC] }]);
    await settle();
    answer(
      new Map([
        ["0xeth", 1n],
        ["0xusdc", 99n]
      ])
    );
    await late;
    await settle();

    expect(state().networks.get(1)?.balances.get("0xusdc")).toBe(3n);
    expect(state().networks.get(1)?.balances.get("0xeth")).toBe(1n);
  });

  it("forgets the answers for a wallet nobody looks at any more", async () => {
    let answer: (balances: Map<string, bigint>) => void = () => undefined;

    read.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        })
    );
    const first = readWalletHoldings(newWallet(), [
      { chainId: 1, tokens: [ETH] }
    ]);
    const other = newWallet();

    await readWalletHoldings(other, []);
    answer(new Map([["0xeth", 1n]]));
    await first;
    await settle();

    expect(state().account).toBe(other.toLowerCase());
    expect(state().networks.size).toBe(0);
  });

  it("asks no more than sixteen networks at the same time", async () => {
    let running = 0;
    let most = 0;

    read.mockImplementation(async () => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((resolve) => setTimeout(resolve, 50));
      running -= 1;

      return new Map([["0xeth", 0n]]);
    });
    const reading = readWalletHoldings(
      newWallet(),
      Array.from({ length: 40 }, (_, index) => ({
        chainId: index + 1,
        tokens: [ETH]
      }))
    );

    await vi.advanceTimersByTimeAsync(400);
    await reading;

    expect(read).toHaveBeenCalledTimes(40);
    expect(most).toBe(16);
  });
});

describe("what is held", () => {
  const networks = new Map(
    [
      { amount: 500n, chainId: 10, token: coin("OP", 10, "2") },
      { amount: 3n, chainId: 1, token: coin("ETH", 1, "2000") },
      { amount: 1n, chainId: 56, token: coin("DUST", 56, "0.2") }
    ].map(({ amount, chainId, token }) => [
      chainId,
      {
        balances: new Map([[token.address.toLowerCase(), amount]]),
        readAt: 1,
        tokens: [token]
      }
    ])
  );

  it("comes with the most valuable first", () => {
    expect(
      heldAssets(networks).map(({ token, usd }) => [token.symbol, usd])
    ).toEqual([
      ["ETH", 6000],
      ["OP", 1000],
      ["DUST", 0.2]
    ]);
  });

  it("says which networks are in use", () => {
    expect(networksInUse(networks)).toEqual([1, 10]);
  });
});
