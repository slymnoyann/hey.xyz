import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveManagerActivity } from "@/helpers/managers/fetchManagerLastActivity";

const MANAGER_A = "0x1111111111111111111111111111111111111111";
const MANAGER_B = "0x2222222222222222222222222222222222222222";
const MANAGER_C = "0x3333333333333333333333333333333333333333";
const MANAGER_D = "0x4444444444444444444444444444444444444444";

const RESPONSE_TIMESTAMP = "2026-09-30T04:07:54.000000Z";

const jsonResponse = (body: unknown, ok = true) =>
  ({ json: async () => body, ok }) as unknown as Response;

const stubFetch = (handler: (url: string) => Response) => {
  vi.stubGlobal("fetch", (input: RequestInfo | URL) =>
    Promise.resolve(handler(String(input)))
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("resolveManagerActivity", () => {
  it("reads the newest outgoing transaction and a positive nonce", async () => {
    stubFetch((url) =>
      url.includes("/transactions")
        ? jsonResponse({ items: [{ timestamp: RESPONSE_TIMESTAMP }] })
        : jsonResponse({ result: "0x4" })
    );

    const snapshot = await resolveManagerActivity(MANAGER_A);

    expect(snapshot.lastActivityAtMs).toBe(Date.parse(RESPONSE_TIMESTAMP));
    expect(snapshot.hasEverTransacted).toBe(true);
  });

  it("treats a zero nonce as never transacted", async () => {
    stubFetch((url) =>
      url.includes("/transactions")
        ? jsonResponse({ items: [] })
        : jsonResponse({ result: "0x0" })
    );

    const snapshot = await resolveManagerActivity(MANAGER_B);

    expect(snapshot.hasEverTransacted).toBe(false);
    expect(snapshot.lastActivityAtMs).toBeNull();
  });

  it("reports unknown when both sources fail", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));

    const snapshot = await resolveManagerActivity(MANAGER_C);

    expect(snapshot.hasEverTransacted).toBeNull();
    expect(snapshot.lastActivityAtMs).toBeNull();
  });

  it("falls back to the nonce when the explorer fails", async () => {
    stubFetch((url) =>
      url.includes("/transactions")
        ? jsonResponse(null, false)
        : jsonResponse({ result: "0x2" })
    );

    const snapshot = await resolveManagerActivity(MANAGER_D);

    expect(snapshot.hasEverTransacted).toBe(true);
    expect(snapshot.lastActivityAtMs).toBeNull();
  });
});
