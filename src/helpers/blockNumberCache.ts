import type { PublicClient } from "viem";

const BLOCK_NUMBER_TTL_MS = 2000;

interface CachedBlockNumber {
  block: bigint;
  fetchedAt: number;
}

let cached: CachedBlockNumber | null = null;

export const blockNumberCache = {
  async get(client: PublicClient): Promise<bigint> {
    const now = Date.now();

    if (cached && now - cached.fetchedAt < BLOCK_NUMBER_TTL_MS) {
      return cached.block;
    }

    const block = await client.getBlockNumber();
    cached = { block, fetchedAt: now };
    return block;
  },

  reset(): void {
    cached = null;
  }
};
