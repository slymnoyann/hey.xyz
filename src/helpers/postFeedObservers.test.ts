import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  observed = new Set<Element>();
  options: IntersectionObserverInit | undefined;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit
  ) {
    this.callback = callback;
    this.options = options;
    FakeIntersectionObserver.instances.push(this);
  }

  disconnect(): void {
    this.observed.clear();
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  emit(entries: Partial<IntersectionObserverEntry>[]): void {
    this.callback(
      entries as IntersectionObserverEntry[],
      this as unknown as IntersectionObserver
    );
  }
}

const createFakeElement = (hidden = false): Element =>
  ({
    closest: () => (hidden ? ({} as Element) : null)
  }) as unknown as Element;

describe("postFeedObservers", () => {
  beforeEach(() => {
    vi.resetModules();
    FakeIntersectionObserver.instances = [];
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    vi.stubGlobal("document", { hidden: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shares one IntersectionObserver across many feed posts", async () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false })
    });
    const { observePostSeen } = await import("@/helpers/postFeedObservers");

    const cleanups: (() => void)[] = [];
    for (let i = 0; i < 40; i++) {
      cleanups.push(
        observePostSeen(createFakeElement(), {
          onSeen: vi.fn(),
          onUnseen: vi.fn()
        })
      );
    }

    expect(FakeIntersectionObserver.instances).toHaveLength(1);
    expect(FakeIntersectionObserver.instances[0]?.observed.size).toBe(40);

    for (const cleanup of cleanups) {
      cleanup();
    }
    expect(FakeIntersectionObserver.instances[0]?.observed.size).toBe(0);
  });

  it("ignores seen callbacks while an element is inside a covered keep-alive layer", async () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false })
    });
    const { observePostSeen } = await import("@/helpers/postFeedObservers");

    const onSeen = vi.fn();
    const onUnseen = vi.fn();
    const hiddenEl = createFakeElement(true);

    const cleanup = observePostSeen(hiddenEl, { onSeen, onUnseen });
    FakeIntersectionObserver.instances[0]?.emit([
      {
        intersectionRatio: 0.9,
        intersectionRect: { height: 300 } as DOMRectReadOnly,
        isIntersecting: true,
        rootBounds: { height: 800 } as DOMRectReadOnly,
        target: hiddenEl
      }
    ]);

    expect(onSeen).not.toHaveBeenCalled();
    expect(onUnseen).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it("skips viewport scroll prefetch on compact mobile viewports", async () => {
    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query === "(max-width: 1023px)"
      })
    });
    const { observePostViewportPrefetch } = await import(
      "@/helpers/postFeedObservers"
    );

    const onPrefetch = vi.fn();
    const cleanup = observePostViewportPrefetch(
      createFakeElement(),
      "post-1",
      onPrefetch
    );

    expect(FakeIntersectionObserver.instances).toHaveLength(0);
    cleanup();
  });
});
