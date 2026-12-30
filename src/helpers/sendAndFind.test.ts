import type { Chain, PublicClient } from "viem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findSentTransaction, sendAndFind } from "./sendAndFind";

const ME = "0xAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAb" as const;
const TO = "0xcDcDcDcDcDcDcDcDcDcDcDcDcDcDcDcDcDcDcDcD" as const;
const HASH = `0x${"1".repeat(64)}` as const;
const REQUEST = {
  chain: {} as Chain,
  data: "0x12345678aa",
  to: TO,
  value: 0n
} as const;

const sent = (more: Record<string, unknown> = {}) => ({
  from: ME.toLowerCase(),
  hash: HASH,
  // The wallet has put something of its own behind it.
  input: "0x12345678aaff",
  to: TO.toLowerCase(),
  ...more
});

/** A network whose blocks are given; `keepsPast` is false for a pruned one. */
const network = (
  blocks: Record<number, unknown[]>,
  { firstNonce = 7, head = 100, keepsPast = true } = {}
) => {
  const state = { blocks, head };
  const countAt = (block: number) =>
    firstNonce +
    Object.entries(state.blocks)
      .filter(([number]) => Number(number) <= block)
      .flatMap(([, transactions]) => transactions as { from: string }[])
      .filter(({ from }) => from === ME.toLowerCase()).length;
  const client = {
    getBlock: vi.fn(async ({ blockNumber }: { blockNumber: bigint }) => ({
      transactions: state.blocks[Number(blockNumber)] ?? []
    })),
    getBlockNumber: vi.fn(async () => BigInt(state.head)),
    getTransactionCount: vi.fn(
      async ({ blockNumber }: { blockNumber?: bigint }) => {
        if (blockNumber !== undefined && !keepsPast) {
          throw new Error("missing trie node");
        }

        return countAt(Number(blockNumber ?? state.head));
      }
    )
  };

  return { client: client as unknown as PublicClient, spies: client, state };
};

describe("findSentTransaction", () => {
  const start = { block: 40n, nonce: 7 };

  it("finds it between then and now without reading every block", async () => {
    const { client, spies } = network({ 73: [sent()] });

    expect(await findSentTransaction(client, ME, start, REQUEST)).toBe(HASH);
    expect(spies.getBlock).toHaveBeenCalledTimes(1);
  });

  it("is not taken in by something else that was sent", async () => {
    const other = sent({ hash: "0x2", to: "0xother" });

    expect(
      await findSentTransaction(
        network({ 50: [other] }).client,
        ME,
        start,
        REQUEST
      )
    ).toBeNull();
    // Another call to the same contract is not it either.
    expect(
      await findSentTransaction(
        network({ 50: [sent({ input: "0xffffffff" })] }).client,
        ME,
        start,
        REQUEST
      )
    ).toBeNull();
    expect(
      await findSentTransaction(
        network({ 50: [other], 51: [sent()] }).client,
        ME,
        start,
        REQUEST
      )
    ).toBe(HASH);
  });

  it("does not ask any further while nothing has gone through", async () => {
    const { client, spies } = network({ 60: [sent({ from: "0xelse" })] });

    expect(await findSentTransaction(client, ME, start, REQUEST)).toBeNull();
    expect(spies.getBlockNumber).not.toHaveBeenCalled();
  });

  it("reads the last blocks where a network keeps no past", async () => {
    const pruned = { keepsPast: false };

    expect(
      await findSentTransaction(
        network({ 91: [sent()] }, pruned).client,
        ME,
        start,
        REQUEST
      )
    ).toBe(HASH);

    // Too long ago: better not to know than to read the whole chain.
    const { client, spies } = network(
      { 45: [sent()] },
      { ...pruned, head: 5000 }
    );
    expect(await findSentTransaction(client, ME, start, REQUEST)).toBeNull();
    expect(spies.getBlock.mock.calls.length).toBeLessThanOrEqual(61);
  });
});

describe("sendAndFind", () => {
  const wallet = (sendTransaction: () => Promise<unknown>) =>
    ({ account: { address: ME }, sendTransaction }) as never;
  const silence = () => new Promise(() => undefined);

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("takes the wallet's word and asks nobody else", async () => {
    const { client, spies } = network({});

    expect(
      await sendAndFind(
        wallet(async () => HASH),
        client,
        REQUEST
      )
    ).toBe(HASH);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(spies.getTransactionCount).toHaveBeenCalledTimes(1);
  });

  it("finds what a wallet that fell silent has sent", async () => {
    const { client, state } = network({});
    const found = vi.fn();

    void sendAndFind(wallet(silence), client, REQUEST).then(found);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(found).not.toHaveBeenCalled();

    state.blocks[140] = [sent()];
    state.head = 150;
    await vi.advanceTimersByTimeAsync(4100);
    expect(found).toHaveBeenCalledWith(HASH);
  });

  it("looks at once when someone comes back from the wallet", async () => {
    const page = Object.assign(new EventTarget(), {
      visibilityState: "visible"
    });
    vi.stubGlobal("document", page);
    vi.stubGlobal("window", new EventTarget());
    const { client, state } = network({});
    const found = vi.fn();

    void sendAndFind(wallet(silence), client, REQUEST).then(found);
    await vi.advanceTimersByTimeAsync(1000);
    state.blocks[101] = [sent()];
    state.head = 102;
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(found).toHaveBeenCalledWith(HASH);
  });

  it("does not call a broken connection a failed transaction", async () => {
    const { client } = network({ 100: [] });
    const broken = network({});

    await expect(
      sendAndFind(
        wallet(async () => {
          throw new Error("User rejected the request.");
        }),
        client,
        REQUEST
      )
    ).rejects.toThrow("rejected");

    // It went through just before the connection broke.
    const answer = sendAndFind(
      wallet(async () => {
        broken.state.blocks[100] = [sent()];
        throw new Error("WebSocket connection failed");
      }),
      broken.client,
      REQUEST
    );
    await vi.advanceTimersByTimeAsync(10);
    expect(await answer).toBe(HASH);

    await expect(
      sendAndFind(
        wallet(async () => {
          throw new Error("WebSocket connection failed");
        }),
        network({}).client,
        REQUEST
      )
    ).rejects.toThrow("WebSocket");
  });
});
