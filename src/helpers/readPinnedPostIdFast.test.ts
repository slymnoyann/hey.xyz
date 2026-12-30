import { decodeFunctionData } from "viem";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PIN_POST_ACCOUNT_ACTION_READ_ABI } from "@/helpers/pinPostAccountActionAbi";
import { readPinnedPostIdFast } from "@/helpers/readPinnedPostIdFast";

const ADDRESS = "0xAbCdEf0123456789aBcDeF0123456789abcdef01";
const answer = (body: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (..._args: unknown[]) => Response.json(body))
  );

describe("readPinnedPostIdFast", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks the same question viem would", async () => {
    answer({ result: `0x${"0".repeat(62)}2a` });

    expect(await readPinnedPostIdFast(ADDRESS)).toBe(42n);

    const [, init] = vi.mocked(fetch).mock.calls[0];
    const { params } = JSON.parse(String(init?.body));
    const call = decodeFunctionData({
      abi: PIN_POST_ACCOUNT_ACTION_READ_ABI,
      data: params[0].data
    });

    expect(call.functionName).toBe("pinnedPosts");
    expect(String(call.args?.[0]).toLowerCase()).toBe(ADDRESS.toLowerCase());
  });

  it("returns null when the node answers with an error", async () => {
    answer({ error: { code: -32000 } });

    expect(await readPinnedPostIdFast(ADDRESS)).toBeNull();
  });
});
