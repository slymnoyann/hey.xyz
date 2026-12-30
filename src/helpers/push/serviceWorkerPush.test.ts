import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolvePushNotificationTag } from "@/helpers/push/pushNotificationTag";
import { resolvePushNotificationPath } from "@/helpers/push/resolvePushNotificationPath";

/**
 * The service worker cannot import app code, so it carries its own copy of the
 * push rules. This runs the shipped file and holds it to the app's version.
 */

type Data = Record<string, string>;
type Handler = (event: unknown) => void;

const SOURCE = readFileSync(
  join(process.cwd(), "public/firebase-messaging-sw.js"),
  "utf8"
);

const showNotification = vi.fn();
const openWindow = vi.fn();
const handlers = new Map<string, Handler>();
let receive: (payload: { data: Data }) => Promise<unknown>;

beforeEach(() => {
  showNotification.mockReset();
  openWindow.mockReset();
  runInNewContext(SOURCE, {
    caches: {},
    clients: { matchAll: async () => [], openWindow },
    firebase: {
      initializeApp: () => undefined,
      messaging: () => ({
        onBackgroundMessage: (handler: typeof receive) => {
          receive = handler;
        }
      })
    },
    importScripts: () => undefined,
    self: {
      addEventListener: (name: string, handler: Handler) =>
        handlers.set(name, handler),
      location: { origin: "https://hey.xyz" },
      navigator: {},
      registration: { getNotifications: async () => [], showNotification }
    },
    URL
  });
});

const click = async (data: Data): Promise<string> => {
  let opened: Promise<unknown> = Promise.resolve();
  handlers.get("notificationclick")?.({
    notification: { close: () => undefined, data },
    waitUntil: (work: Promise<unknown>) => {
      opened = work;
    }
  });
  await opened;

  return new URL(openWindow.mock.calls.at(-1)?.[0]).pathname;
};

const LOAN_ALERT: Data = {
  body: "Pay 406 USDC or add shares to be safe again.",
  kind: "stockLoan",
  notificationStableID: "stockLoan:warn:1",
  title: "The safety margin on your USDC loan is down to 18%"
};

describe("firebase-messaging-sw.js", () => {
  it("shows a loan alert with what to do, and is heard replacing one", async () => {
    await receive({ data: LOAN_ALERT });

    expect(showNotification).toHaveBeenCalledWith(
      LOAN_ALERT.title,
      expect.objectContaining({
        body: LOAN_ALERT.body,
        renotify: true,
        tag: resolvePushNotificationTag(LOAN_ALERT)
      })
    );
    expect(await click(LOAN_ALERT)).toBe("/stock");
  });

  it.each<Data>([
    LOAN_ALERT,
    { kind: "tokenDistributed", notificationStableID: "t-1" },
    { kind: "comment", notificationStableID: "c-1", postId: "0x1" },
    { actorAddress: "0xactor", kind: "follow", notificationStableID: "f-1" },
    { kind: "unknown" }
  ])("opens and tags $kind like the app does", async (data) => {
    await receive({ data: { ...data, title: "Title" } });

    expect(showNotification.mock.calls[0][1].tag).toBe(
      resolvePushNotificationTag(data)
    );
    expect(await click(data)).toBe(resolvePushNotificationPath(data));
  });
});
