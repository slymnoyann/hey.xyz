import { describe, expect, it, vi } from "vitest";
import {
  ChatAccountChangedError,
  ChatAuthError,
  type ChatClientDeps,
  createChatClient
} from "./chatClient";

const ALICE = "0x00000000000000000000000000000000000000a1";
const BOB = "0x00000000000000000000000000000000000000b2";

interface Call {
  action: string;
  authorization: null | string;
  body: Record<string, unknown>;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status
  });

const setup = (
  respond: (call: Call, index: number) => Response,
  overrides: Partial<ChatClientDeps> = {}
) => {
  const calls: Call[] = [];
  let active: null | string = ALICE;
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    const call: Call = {
      action: String(input).replace("/api/chat/", ""),
      authorization: headers.get("Authorization"),
      body: JSON.parse(String(init?.body ?? "{}"))
    };
    calls.push(call);

    return respond(call, calls.length - 1);
  });
  const deps: ChatClientDeps = {
    fetch: fetch as unknown as typeof globalThis.fetch,
    getAccessToken: vi.fn(async () => "token-1"),
    getActiveAccount: () => active,
    refreshAccessToken: vi.fn(async () => "token-2"),
    ...overrides
  };

  return {
    calls,
    client: createChatClient(deps),
    deps,
    setActive: (account: null | string) => {
      active = account;
    }
  };
};

const loginOk = (account: string) =>
  json(200, { data: { account }, status: "SUCCESS" });

describe("createChatClient", () => {
  it("opens one session per account and sends the bearer only to login", async () => {
    const { calls, client } = setup((call) =>
      call.action === "login"
        ? loginOk(ALICE.toUpperCase().replace("0X", "0x"))
        : json(200, { data: [], status: "SUCCESS" })
    );

    await client.threads();
    await client.threads();

    expect(calls.map((call) => call.action)).toEqual([
      "login",
      "threads",
      "threads"
    ]);
    expect(calls[0]).toMatchObject({
      authorization: "Bearer token-1",
      body: { account: ALICE }
    });
    expect(calls[1]).toMatchObject({
      authorization: null,
      body: { owner: ALICE }
    });
  });

  it("declines a request for the signed-in account", async () => {
    const { calls, client } = setup((call) =>
      call.action === "login"
        ? loginOk(ALICE)
        : json(200, { data: null, status: "SUCCESS" })
    );

    await client.ignore(BOB.toUpperCase().replace("0X", "0x"));

    expect(calls.at(-1)).toMatchObject({
      action: "ignore",
      body: { owner: ALICE, peer: BOB }
    });
  });

  it("refreshes the Lens token, logs in again and retries once on 401", async () => {
    const { calls, client, deps } = setup((call, index) => {
      if (call.action === "login") {
        return loginOk(ALICE);
      }

      return index === 1
        ? json(401, { status: "FAILED" })
        : json(200, { data: null, status: "SUCCESS" });
    });

    await expect(client.thread(BOB)).resolves.toBeNull();

    expect(deps.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(calls.map((call) => [call.action, call.authorization])).toEqual([
      ["login", "Bearer token-1"],
      ["thread", null],
      ["login", "Bearer token-2"],
      ["thread", null]
    ]);
  });

  it("asks the user to sign in when the retry is refused too", async () => {
    const { calls, client } = setup((call) =>
      call.action === "login" ? loginOk(ALICE) : json(401, { status: "FAILED" })
    );

    await expect(client.threads()).rejects.toBeInstanceOf(ChatAuthError);
    expect(calls.filter((call) => call.action === "threads")).toHaveLength(2);
  });

  it("refuses a session verified for another account", async () => {
    const { client } = setup(() => loginOk(BOB));

    await expect(client.threads()).rejects.toBeInstanceOf(ChatAuthError);
  });

  it("discards a result that lands after an account switch", async () => {
    const harness = setup((call) => {
      if (call.action === "login") {
        return loginOk(ALICE);
      }

      harness.setActive(BOB);
      return json(200, { data: [], status: "SUCCESS" });
    });

    await expect(harness.client.threads()).rejects.toBeInstanceOf(
      ChatAccountChangedError
    );
  });

  it("discards a token refresh that lands after an account switch", async () => {
    const harness = setup(
      (call) =>
        call.action === "login"
          ? loginOk(ALICE)
          : json(401, { status: "FAILED" }),
      {
        refreshAccessToken: async () => {
          harness.setActive(BOB);
          return "token-for-alice";
        }
      }
    );

    await expect(harness.client.threads()).rejects.toBeInstanceOf(
      ChatAccountChangedError
    );
    expect(
      harness.calls.filter((call) => call.action === "login")
    ).toHaveLength(1);
  });

  it("opens a fresh session for the next account", async () => {
    const harness = setup((call) =>
      call.action === "login"
        ? loginOk(String(call.body.account))
        : json(200, { data: [], status: "SUCCESS" })
    );

    await harness.client.threads();
    harness.setActive(BOB);
    await harness.client.threads();

    expect(
      harness.calls
        .filter((call) => call.action === "login")
        .map((call) => call.body.account)
    ).toEqual([ALICE, BOB]);
    expect(harness.calls.at(-1)?.body).toEqual({ owner: BOB });
  });
});

describe("chat attachments", () => {
  const fileSetup = (respond: (url: string, init: RequestInit) => Response) => {
    const requests: { headers: Headers; init: RequestInit; url: string }[] = [];
    const fetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        requests.push({
          headers: new Headers(init?.headers),
          init: init ?? {},
          url
        });

        return url.endsWith("/login")
          ? loginOk(ALICE)
          : respond(url, init ?? {});
      }
    );
    const client = createChatClient({
      fetch: fetch as unknown as typeof globalThis.fetch,
      getAccessToken: async () => "token-1",
      getActiveAccount: () => ALICE,
      refreshAccessToken: async () => "token-2"
    });

    return { client, requests };
  };

  it("asks for an upload ticket, then sends the raw bytes as the account", async () => {
    const UPLOAD = "123e4567-e89b-42d3-a456-426614174000";
    const { client, requests } = fileSetup((url) =>
      url.endsWith("/prepare-file")
        ? json(200, { data: { uploadId: UPLOAD }, status: "SUCCESS" })
        : json(201, { data: null, status: "SUCCESS" })
    );
    const file = new Blob(["hello"], { type: "text/plain" });

    await client.sendFile(BOB, "Bob", "caption", "id-1", {
      file,
      fileName: "note.txt"
    });

    const prepare = requests.find((r) => r.url.endsWith("/prepare-file"));
    expect(JSON.parse(String(prepare?.init.body))).toEqual({
      fileName: "note.txt",
      id: "id-1",
      name: "Bob",
      owner: ALICE,
      peer: BOB,
      size: 5,
      text: "caption"
    });

    const upload = requests.at(-1);
    expect(upload?.url).toBe(`/api/chat/attachments/${UPLOAD}`);
    expect(upload?.init.method).toBe("PUT");
    expect(upload?.init.body).toBe(file);
    expect(upload?.headers.get("Content-Type")).toBe(
      "application/octet-stream"
    );
    expect(upload?.headers.get("X-Orb-Account")).toBe(ALICE);
    expect(upload?.headers.get("Authorization")).toBeNull();
  });

  it("returns downloaded bytes and reports an inbox refusal as an error", async () => {
    let refuse = false;
    const { client } = fileSetup(() =>
      refuse
        ? json(400, { msg: "nope", status: "FAILED" })
        : new Response(new Uint8Array([1, 2, 3]), {
            headers: { "Content-Type": "application/octet-stream" },
            status: 200
          })
    );

    const blob = await client.downloadFile(BOB, "7");
    expect(blob.size).toBe(3);

    refuse = true;
    await expect(client.downloadFile(BOB, "7")).rejects.toThrow("nope");
  });

  describe("session hint", () => {
    const hintStore = (initial: null | string) => {
      let value = initial;

      return {
        clear: vi.fn(() => {
          value = null;
        }),
        read: () => value,
        value: () => value,
        write: vi.fn((account: string) => {
          value = account;
        })
      };
    };

    it("skips login when this browser already holds the account's session", async () => {
      const hint = hintStore(ALICE);
      const { calls, client } = setup(
        () => json(200, { data: [], status: "SUCCESS" }),
        { sessionHint: hint }
      );

      await client.threads();
      await client.threads();

      expect(calls.map((call) => call.action)).toEqual(["threads", "threads"]);
    });

    it("logs in first when the hint names another account", async () => {
      const hint = hintStore(BOB);
      const { calls, client } = setup(
        (call) =>
          call.action === "login"
            ? loginOk(ALICE)
            : json(200, { data: [], status: "SUCCESS" }),
        { sessionHint: hint }
      );

      await client.threads();

      expect(calls.map((call) => call.action)).toEqual(["login", "threads"]);
      expect(hint.value()).toBe(ALICE);
    });

    it("reopens a stale session with the current token, without a refresh", async () => {
      const hint = hintStore(ALICE);
      const { calls, client, deps } = setup(
        (call, index) => {
          if (call.action === "login") {
            return loginOk(ALICE);
          }

          return index === 0
            ? json(403, { status: "FAILED" })
            : json(200, { data: [], status: "SUCCESS" });
        },
        { sessionHint: hint }
      );

      await client.threads();

      expect(calls.map((call) => [call.action, call.authorization])).toEqual([
        ["threads", null],
        ["login", "Bearer token-1"],
        ["threads", null]
      ]);
      expect(deps.refreshAccessToken).not.toHaveBeenCalled();
      expect(hint.value()).toBe(ALICE);
    });

    it("refreshes the token when the stale session's login is refused", async () => {
      const hint = hintStore(ALICE);
      const { calls, client } = setup(
        (call, index) => {
          if (call.action === "login") {
            return call.authorization === "Bearer token-2"
              ? loginOk(ALICE)
              : json(401, { status: "FAILED" });
          }

          return index === 0
            ? json(401, { status: "FAILED" })
            : json(200, { data: [], status: "SUCCESS" });
        },
        { sessionHint: hint }
      );

      await client.threads();

      expect(calls.map((call) => [call.action, call.authorization])).toEqual([
        ["threads", null],
        ["login", "Bearer token-1"],
        ["login", "Bearer token-2"],
        ["threads", null]
      ]);
    });

    it("forgets the hint on logout", async () => {
      const hint = hintStore(ALICE);
      const { client } = setup(
        () => json(200, { data: null, status: "SUCCESS" }),
        { sessionHint: hint }
      );

      await client.logout();

      expect(hint.value()).toBeNull();
    });
  });
});
