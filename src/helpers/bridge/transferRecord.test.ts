import { describe, expect, it } from "vitest";
import {
  addBridgeRecord,
  arrivalsOf,
  type BridgeRecord,
  type BridgeTransfer,
  readBridgeRecords,
  toBridgeRecord
} from "@/helpers/bridge/transferRecord";

const hash = (index: number) => `0x${index.toString(16).padStart(64, "0")}`;
const leg = {
  amount: "50000000000000000",
  chainId: 8453,
  chainLogo: null,
  chainName: "Base",
  decimals: 18,
  explorer: null,
  symbol: "ETH",
  tokenAddress: "0x0000000000000000000000000000000000000000",
  tokenLogo: null,
  usd: 78
};
const transfer = (index: number): BridgeTransfer => ({
  from: leg,
  gasTopUp: null,
  hash: hash(index),
  minimum: null,
  owner: "0x1",
  person: null,
  recipient: "0x1",
  seconds: 10,
  sentAt: index,
  to: { ...leg, chainId: 232, chainName: "Lens", symbol: "GHO" },
  tracking: { provider: "gaszip" },
  via: "Gas.zip"
});
const ended = (index: number): BridgeRecord => ({
  ...toBridgeRecord(transfer(index)),
  state: "DONE"
});

describe("arrivalsOf", () => {
  it("names every network a transfer goes to", () => {
    expect(arrivalsOf(transfer(1)).map(({ chainId }) => chainId)).toEqual([
      232
    ]);
    expect(
      arrivalsOf({ ...transfer(1), others: [{ ...leg, chainId: 10 }] }).map(
        ({ chainId }) => chainId
      )
    ).toEqual([232, 10]);
  });
});

describe("readBridgeRecords", () => {
  it("gives back what was kept", () => {
    const kept = JSON.parse(JSON.stringify([ended(2), ended(1)]));

    expect(readBridgeRecords(kept)).toEqual([ended(2), ended(1)]);
  });

  it("drops a spoilt entry and keeps the rest", () => {
    const fine = ended(1);

    expect(
      readBridgeRecords([
        null,
        3,
        { ...fine, hash: "0x12" },
        { ...fine, id: undefined },
        { ...fine, state: "GONE" },
        { ...fine, tracking: { provider: "other" } },
        { ...fine, to: { ...fine.to, amount: "1.5" } },
        { ...fine, others: [{ ...leg, chainId: "10" }] },
        { ...fine, others: "OP" },
        fine
      ])
    ).toEqual([fine]);
    expect(readBridgeRecords({ 0: fine })).toEqual([]);
    expect(readBridgeRecords(undefined)).toEqual([]);
  });
});

describe("addBridgeRecord", () => {
  it("puts the newest first and keeps each once", () => {
    const list = addBridgeRecord([ended(1)], toBridgeRecord(transfer(2)));

    expect(list.map(({ id }) => id)).toEqual([hash(2), hash(1)]);
    expect(addBridgeRecord(list, ended(1)).map(({ id }) => id)).toEqual([
      hash(1),
      hash(2)
    ]);
  });

  it("lets the oldest go, but never one that is on its way", () => {
    let list: BridgeRecord[] = [toBridgeRecord(transfer(0))];

    for (let index = 1; index <= 60; index += 1) {
      list = addBridgeRecord(list, ended(index));
    }

    expect(list).toHaveLength(50);
    expect(list[0].id).toBe(hash(60));
    expect(list.at(-1)?.id).toBe(hash(0));
    expect(list.at(-2)?.id).toBe(hash(12));
  });
});
