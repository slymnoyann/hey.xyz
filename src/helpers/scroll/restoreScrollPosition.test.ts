import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isRestoringScroll,
  restoreScrollPosition
} from "@/helpers/scroll/restoreScrollPosition";

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: ResizeObserverCallback;
  disconnected = false;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  observe(): void {}
  unobserve(): void {}

  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

describe("restoreScrollPosition", () => {
  let rafQueue: FrameRequestCallback[] = [];
  let nextRafId = 1;

  beforeEach(() => {
    rafQueue = [];
    nextRafId = 1;
    FakeResizeObserver.instances = [];
    vi.useFakeTimers();
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      removeEventListener: vi.fn(),
      setTimeout: globalThis.setTimeout.bind(globalThis)
    });
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return nextRafId++;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const createScrollElement = ({
    clientHeight,
    scrollHeight,
    initialScrollTop = 0
  }: {
    clientHeight: number;
    scrollHeight: number;
    initialScrollTop?: number;
  }) => {
    let currentScrollTop = initialScrollTop;
    let currentScrollHeight = scrollHeight;
    let writeCount = 0;
    const listeners = new Map<string, Set<EventListener>>();

    const element = {
      addEventListener: (type: string, listener: EventListener) => {
        const set = listeners.get(type) ?? new Set();
        set.add(listener);
        listeners.set(type, set);
      },
      get clientHeight() {
        return clientHeight;
      },
      dispatchEvent: (event: Event) => {
        for (const listener of listeners.get(event.type) ?? []) {
          listener(event);
        }
        return true;
      },
      removeEventListener: (type: string, listener: EventListener) => {
        listeners.get(type)?.delete(listener);
      },
      get scrollHeight() {
        return currentScrollHeight;
      },
      get scrollTop() {
        return currentScrollTop;
      },
      set scrollTop(value: number) {
        writeCount += 1;
        currentScrollTop = value;
      }
    } as unknown as HTMLElement;

    return {
      element,
      getWriteCount: () => writeCount,
      setScrollHeight: (next: number) => {
        currentScrollHeight = next;
      }
    };
  };

  it("cancels immediately on touchstart even right after initial apply", () => {
    const { element, setScrollHeight } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 800
    });

    restoreScrollPosition(element, 500);
    // Clamped initially to max = 200; burst loop is scheduled.
    expect(element.scrollTop).toBe(200);
    expect(rafQueue.length).toBe(1);

    // User immediately touches to scroll — must cancel right away.
    element.dispatchEvent(new Event("touchstart"));
    expect(FakeResizeObserver.instances[0]?.disconnected).toBe(true);

    // Even if height grows and queued rAF fires, restore must not override user.
    setScrollHeight(2000);
    element.scrollTop = 350;
    const queued = rafQueue.shift();
    queued?.(16);

    expect(element.scrollTop).toBe(350);
  });

  it("skips burst frames once initial apply already reaches targetTop", () => {
    const { element, getWriteCount } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 2000
    });

    const cleanup = restoreScrollPosition(element, 420);

    expect(element.scrollTop).toBe(420);
    expect(getWriteCount()).toBe(1);
    expect(rafQueue.length).toBe(0);

    cleanup();
  });

  it("stops looking as soon as the height allows the place", () => {
    const { element, setScrollHeight } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 800
    });

    const cleanup = restoreScrollPosition(element, 500);
    expect(element.scrollTop).toBe(200);

    // Frame 1: still short
    rafQueue.shift()?.(16);
    expect(rafQueue.length).toBe(1);

    // Height grows before frame 2: settles and stops scheduling frames
    setScrollHeight(1400);
    rafQueue.shift()?.(32);
    expect(element.scrollTop).toBe(500);
    expect(rafQueue.length).toBe(0);

    cleanup();
  });

  it("waits for a page that is back at its height long after the first frames", () => {
    const { element, setScrollHeight } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 600
    });

    const cleanup = restoreScrollPosition(element, 380);

    for (let frame = 0; frame < 30; frame += 1) {
      rafQueue.shift()?.(frame * 16);
    }
    expect(element.scrollTop).toBe(0);

    setScrollHeight(1800);
    rafQueue.shift()?.(500);
    expect(element.scrollTop).toBe(380);
    expect(rafQueue.length).toBe(0);

    cleanup();
  });

  it("gives up after a while on a page that stays shorter", () => {
    const { element } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 700
    });
    restoreScrollPosition(element, 380);

    vi.advanceTimersByTime(1500);
    expect(isRestoringScroll(element)).toBe(false);

    rafQueue.shift()?.(1600);
    expect(rafQueue.length).toBe(0);
    expect(element.scrollTop).toBe(100);
  });

  it("says so only while it is under way", () => {
    const { element } = createScrollElement({
      clientHeight: 600,
      scrollHeight: 2000
    });
    expect(isRestoringScroll(element)).toBe(false);

    const cleanup = restoreScrollPosition(element, 420);
    expect(isRestoringScroll(element)).toBe(true);

    cleanup();
    expect(isRestoringScroll(element)).toBe(false);

    restoreScrollPosition(element, 420);
    element.dispatchEvent(new Event("touchstart"));
    expect(isRestoringScroll(element)).toBe(false);
  });
});
