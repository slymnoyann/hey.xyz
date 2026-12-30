import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveNotificationsSeenUntil } from "@/helpers/notifications/resolveNotificationsSeenUntil";
import { notificationStore } from "@/store/persisted/useNotificationStore";

vi.mock("@/helpers/crossTabNotificationBus", () => ({
  broadcastCrossTabNotification: vi.fn()
}));

const ME = "0xme";
const MONDAY = "2026-12-21T08:00:00.000Z";
const TUESDAY = "2026-12-22T08:00:00.000Z";
const FRIDAY = "2026-12-25T08:00:00.000Z";

const store = () => notificationStore.getState();
/** From when on a row is marked as new. */
const rowsReadUntil = () => store().getLastSeenNotificationTimestamp(ME);
/** From when on a notification counts on the bell. */
const bellQuietUntil = () => resolveNotificationsSeenUntil(store(), ME);

describe("looking at the notifications", () => {
  beforeEach(() => {
    notificationStore.setState({
      lastSeenNotificationTimestamps: { [ME]: MONDAY },
      readNotificationIds: {},
      seenNotificationTimestamps: {}
    });
  });

  it("quiets the bell at once and leaves the rows marked", () => {
    store().setNotificationsSeen(ME, FRIDAY);

    expect(bellQuietUntil()).toBe(FRIDAY);
    expect(rowsReadUntil()).toBe(MONDAY);
  });

  it("takes the marks away on the next visit", () => {
    store().setNotificationsSeen(ME, FRIDAY);
    store().beginNotificationVisit(ME);

    expect(rowsReadUntil()).toBe(FRIDAY);
  });

  it("changes nothing on a visit nobody looked in before", () => {
    const before = store().lastSeenNotificationTimestamps;
    store().beginNotificationVisit(ME);

    expect(store().lastSeenNotificationTimestamps).toBe(before);
  });

  it("never goes back in time", () => {
    store().setNotificationsSeen(ME, FRIDAY);
    store().setNotificationsSeen(ME, TUESDAY);

    expect(bellQuietUntil()).toBe(FRIDAY);
  });

  it("keeps one account's bell apart from another's", () => {
    store().setNotificationsSeen("0xother", FRIDAY);

    expect(bellQuietUntil()).toBe(MONDAY);
  });
});
