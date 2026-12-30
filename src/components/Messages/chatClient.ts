/**
 * Client for the hosted lens-simplex DM inbox, reached through the same-origin
 * bridge at `/api/chat/<action>` (`public/chat.php`).
 *
 * - One inbox session per active Lens account, opened with that account's
 *   current access token. The session itself lives in an HttpOnly cookie the
 *   bridge manages; nothing here stores a credential.
 * - On HTTP 401 the Lens access token is refreshed through Hey's own flow, the
 *   session is reopened and the action is retried once.
 * - Every result is checked against the account that asked for it: a result
 *   (or a refreshed token) that lands after an account switch is discarded.
 * - The session cookie outlives the page. When this browser already opened
 *   one for the active account, the first action goes straight to the inbox
 *   instead of waiting on another `login` round trip; a 401 or 403 then opens
 *   a fresh session and retries once, as for any expired session.
 */

export interface ChatThreadSummary {
  name: string;
  peer: string;
  preview: string;
  request: boolean;
  updated: number;
}

export interface ChatMessageFile {
  /** Sender-side id for a file still uploading or queued. */
  clientId?: string;
  kind?: "image" | "video" | "voice";
  name: string;
  /** The bytes are on the inbox and can be downloaded. */
  ready: boolean;
  /** Offered to the reader; `receiveFile` fetches it into the inbox first. */
  receivable: boolean;
  size: number;
}

export interface ChatMessage {
  file?: ChatMessageFile;
  id: string;
  /** A small `data:image/…` thumbnail of an image attachment. */
  imagePreview?: string;
  own: boolean;
  status: string;
  text: string;
}

export interface ChatFileUpload {
  file: Blob;
  fileName: string;
  /** A `data:image/…;base64` thumbnail, at most 12,500 characters. */
  imagePreview?: string;
}

/**
 * Where a first message stands before the peer's inbox has connected:
 * `waiting` — their inbox has not opened since it was sent; `connecting` /
 * `retrying` — it has, and the direct channel is being set up. Absent once
 * the conversation is connected.
 */
export type ChatConnection = "connecting" | "retrying" | "waiting";

export interface ChatThread {
  /** Present while a first message can still be withdrawn. */
  cancelPending?: string;
  canSend: boolean;
  connection?: ChatConnection;
  messages: ChatMessage[];
  name?: string;
  nextBefore: null | number;
  peer?: string;
  request: boolean;
  /** When the conversation last changed (ms). */
  updated?: number;
}

/** The user has to sign in to Hey again before the inbox can open. */
export class ChatAuthError extends Error {
  constructor() {
    super("chat-auth");
    this.name = "ChatAuthError";
  }
}

/** The active account changed while this request was in flight. */
export class ChatAccountChangedError extends Error {
  constructor() {
    super("chat-account-changed");
    this.name = "ChatAccountChangedError";
  }
}

export class ChatRequestError extends Error {
  readonly status: number;

  constructor(status: number, message?: string) {
    super(message || `chat-request-${status}`);
    this.name = "ChatRequestError";
    this.status = status;
  }
}

export interface ChatClientDeps {
  fetch: typeof fetch;
  /** Lowercase address of the active Lens account, or null when signed out. */
  getActiveAccount: () => null | string;
  /** The current access token, refreshed by Hey when it is about to expire. */
  getAccessToken: () => Promise<null | string>;
  /** A new access token from Hey's refresh flow, even if the old one is valid. */
  refreshAccessToken: () => Promise<null | string>;
  /**
   * Remembers which account this browser last opened an inbox session for.
   * Only the address is kept; the session itself stays in the cookie.
   */
  sessionHint?: {
    clear: () => void;
    read: () => null | string;
    write: (account: string) => void;
  };
}

type OwnerAction =
  | "accept"
  | "cancel-pending"
  | "download-file"
  | "ignore"
  | "prepare-file"
  | "receive-file"
  | "send"
  | "thread"
  | "threads";

interface Session {
  account: string;
  /** Taken from the cookie a previous page opened, not verified here yet. */
  assumed?: boolean;
  ready: Promise<void>;
}

const ENDPOINT = "/api/chat/";
/** The inbox's own attachment ceiling. */
export const MAX_CHAT_ATTACHMENT_BYTES = 25 * 1024 * 1024;

export const normalizeChatAddress = (address: string): string =>
  address.trim().toLowerCase();

export const createChatClient = (deps: ChatClientDeps) => {
  let session: null | Session = null;

  const post = (
    action: string,
    body: unknown,
    accessToken?: string,
    owner?: string
  ) =>
    deps.fetch(`${ENDPOINT}${action}`, {
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(owner ? { "X-Orb-Account": owner } : {})
      },
      method: "POST",
      redirect: "error"
    });

  const readData = async (response: Response): Promise<unknown> => {
    const payload = (await response.json().catch(() => null)) as {
      data?: unknown;
      msg?: string;
      status?: string;
    } | null;

    if (!response.ok || payload?.status !== "SUCCESS") {
      throw new ChatRequestError(response.status, payload?.msg);
    }

    return payload.data ?? null;
  };

  const assertActive = (account: string) => {
    if (deps.getActiveAccount() !== account) {
      throw new ChatAccountChangedError();
    }
  };

  const openSession = async (
    account: string,
    accessToken: null | string
  ): Promise<void> => {
    assertActive(account);

    if (!accessToken) {
      throw new ChatAuthError();
    }

    const response = await post("login", { account }, accessToken);
    assertActive(account);

    if (response.status === 401 || response.status === 403) {
      throw new ChatAuthError();
    }

    const data = (await readData(response)) as { account?: string } | null;
    const verified = data?.account ? normalizeChatAddress(data.account) : null;

    if (verified !== account) {
      throw new ChatAuthError();
    }

    deps.sessionHint?.write(account);
  };

  const ensureSession = (account: string, accessToken?: null | string) => {
    if (session?.account === account && accessToken === undefined) {
      return session.ready;
    }

    if (
      accessToken === undefined &&
      session === null &&
      deps.sessionHint?.read() === account
    ) {
      session = { account, assumed: true, ready: Promise.resolve() };

      return session.ready;
    }

    const next: Session = {
      account,
      ready: (async () =>
        openSession(
          account,
          accessToken === undefined ? await deps.getAccessToken() : accessToken
        ))()
    };
    session = next;
    next.ready.catch(() => {
      if (session === next) {
        session = null;
      }
    });

    return next.ready;
  };

  /**
   * Runs one request inside the active account's inbox session, reopening
   * the session once on a 401.
   */
  const withSession = async (
    request: (owner: string) => Promise<Response>
  ): Promise<Response> => {
    const owner = deps.getActiveAccount();

    if (!owner) {
      throw new ChatAuthError();
    }

    await ensureSession(owner);
    assertActive(owner);
    const used = session;
    let response = await request(owner);
    assertActive(owner);

    // An assumed session may belong to a cookie that expired or was replaced
    // by another account's; the inbox answers 401 or 403 for both.
    const assumedRejected =
      Boolean(used?.assumed) &&
      (response.status === 401 || response.status === 403);

    if (response.status === 401 || assumedRejected) {
      if (session && session !== used && session.account === owner) {
        // A concurrent call already reopened the session; reuse it.
        await session.ready;
      } else if (assumedRejected) {
        // Only the cookie is stale: the current access token opens a new
        // session without a token refresh. The refresh runs only if the
        // token itself is refused.
        session = null;
        deps.sessionHint?.clear();

        try {
          await ensureSession(owner, await deps.getAccessToken());
        } catch (error) {
          if (!(error instanceof ChatAuthError)) {
            throw error;
          }

          const refreshed = await deps.refreshAccessToken();
          assertActive(owner);
          await ensureSession(owner, refreshed);
        }
      } else {
        session = null;
        const refreshed = await deps.refreshAccessToken();
        assertActive(owner);
        await ensureSession(owner, refreshed);
      }

      assertActive(owner);
      response = await request(owner);
      assertActive(owner);

      if (response.status === 401) {
        session = null;
        deps.sessionHint?.clear();
        throw new ChatAuthError();
      }
    }

    return response;
  };

  const call = async <T>(
    action: OwnerAction,
    body: Record<string, unknown> = {}
  ): Promise<T> =>
    (await readData(
      await withSession((owner) =>
        post(action, { ...body, owner }, undefined, owner)
      )
    )) as T;

  return {
    accept: (peer: string) =>
      call<ChatThreadSummary>("accept", { peer: normalizeChatAddress(peer) }),
    /** Withdraws a first message the peer's inbox has not picked up yet. */
    cancelPending: (peer: string, id: string) =>
      call<null>("cancel-pending", { id, peer: normalizeChatAddress(peer) }),
    /** The bytes of an attachment that is `ready`. */
    downloadFile: async (peer: string, item: string): Promise<Blob> => {
      const response = await withSession((owner) =>
        post(
          "download-file",
          { item, owner, peer: normalizeChatAddress(peer) },
          undefined,
          owner
        )
      );

      if (
        !response.ok ||
        (response.headers.get("content-type") ?? "").includes("json")
      ) {
        await readData(response);
        throw new ChatRequestError(response.status);
      }

      return response.blob();
    },
    /** Declines a pending request; the inbox then drops that thread. */
    ignore: (peer: string) =>
      call<null>("ignore", { peer: normalizeChatAddress(peer) }),
    /** Ends the inbox session and clears its cookie. Never throws. */
    logout: async () => {
      session = null;
      deps.sessionHint?.clear();

      try {
        await post("logout", {});
      } catch {
        // Signing out of Hey must not depend on the inbox answering.
      }
    },
    /** Accepts a file the peer offered, so it can be downloaded. */
    receiveFile: (peer: string, item: string) =>
      call<null>("receive-file", { item, peer: normalizeChatAddress(peer) }),
    send: (peer: string, name: string, text: string, id: string) =>
      call<null>("send", {
        id,
        name,
        peer: normalizeChatAddress(peer),
        text
      }),
    /**
     * Sends a file with an optional caption. The inbox issues an upload
     * ticket for the message, then takes the raw bytes; reusing `id` after a
     * failure never sends it twice.
     */
    sendFile: async (
      peer: string,
      name: string,
      text: string,
      id: string,
      upload: ChatFileUpload
    ): Promise<void> => {
      const { uploadId } = await call<{ uploadId: string }>("prepare-file", {
        fileName: upload.fileName,
        id,
        name,
        peer: normalizeChatAddress(peer),
        size: upload.file.size,
        text,
        ...(upload.imagePreview ? { imagePreview: upload.imagePreview } : {})
      });

      const response = await withSession((owner) =>
        deps.fetch(`${ENDPOINT}attachments/${encodeURIComponent(uploadId)}`, {
          body: upload.file,
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/octet-stream",
            "X-Orb-Account": owner
          },
          method: "PUT",
          redirect: "error"
        })
      );

      await readData(response);
    },
    thread: (peer: string, before?: number) =>
      call<ChatThread | null>("thread", {
        peer: normalizeChatAddress(peer),
        ...(before === undefined ? {} : { before })
      }),
    threads: () => call<ChatThreadSummary[]>("threads")
  };
};

export type ChatClient = ReturnType<typeof createChatClient>;
