import { afterEach, describe, expect, it, vi } from "vitest";
import { createFeedVisiblePostIdsStore } from "@/helpers/feedVisiblePostIdsStore";

interface MockObserver {
  callback: IntersectionObserverCallback;
  elements: Set<Element>;
  options: IntersectionObserverInit | undefined;
}

const observers: MockObserver[] = [];

class MockIntersectionObserver {
  readonly root = null;
  readonly rootMargin: string;
  readonly thresholds: ReadonlyArray<number> = [];

  private readonly entry: MockObserver;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit
  ) {
    this.entry = { callback, elements: new Set(), options };
    this.rootMargin = options?.rootMargin ?? "0px";
    observers.push(this.entry);
  }

  disconnect = () => {
    this.entry.elements.clear();
  };

  observe = (element: Element) => {
    this.entry.elements.add(element);
  };

  unobserve = (element: Element) => {
    this.entry.elements.delete(element);
  };
}

const notify = (observer: MockObserver, element: Element, ratio: boolean) => {
  observer.callback(
    [
      {
        isIntersecting: ratio,
        target: element
      } as IntersectionObserverEntry
    ],
    {} as IntersectionObserver
  );
};

const createElement = (): Element => ({}) as Element;

const installObserver = () => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
};

afterEach(() => {
  observers.length = 0;
  vi.unstubAllGlobals();
});

describe("feed visible post ids store", () => {
  it("observes every post twice: exact and one and a half screens out", () => {
    installObserver();
    const store = createFeedVisiblePostIdsStore();
    const element = createElement();

    store.observePost(element, "post-1");

    expect(observers).toHaveLength(2);
    expect(observers[0].options?.rootMargin).toBeUndefined();
    expect(observers[1].options?.rootMargin).toBe("150% 0px 150% 0px");
    expect(observers[0].elements.has(element)).toBe(true);
    expect(observers[1].elements.has(element)).toBe(true);
  });

  it("prefetches a post that is near but not yet on screen", () => {
    installObserver();
    const store = createFeedVisiblePostIdsStore();
    const element = createElement();

    store.observePost(element, "post-1");
    notify(observers[1], element, true);

    expect(store.isPostIdNear("post-1")).toBe(true);
    expect(store.isPostIdVisible("post-1")).toBe(false);
  });

  it("keeps a post visible once it reaches the viewport", () => {
    installObserver();
    const store = createFeedVisiblePostIdsStore();
    const element = createElement();

    store.observePost(element, "post-1");
    notify(observers[1], element, true);
    notify(observers[0], element, true);

    expect(store.isPostIdNear("post-1")).toBe(true);
    expect(store.isPostIdVisible("post-1")).toBe(true);
  });

  it("notifies subscribers only when a post id set actually changes", () => {
    installObserver();
    const store = createFeedVisiblePostIdsStore();
    const listener = vi.fn();
    const element = createElement();

    store.subscribe(listener);
    store.observePost(element, "post-1");

    notify(observers[1], element, true);
    expect(listener).toHaveBeenCalledTimes(1);

    notify(observers[1], element, true);
    expect(listener).toHaveBeenCalledTimes(1);

    notify(observers[0], element, true);
    expect(listener).toHaveBeenCalledTimes(2);

    notify(observers[1], element, false);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("drops both signals when the row unmounts", () => {
    installObserver();
    const store = createFeedVisiblePostIdsStore();
    const element = createElement();

    const stopObserving = store.observePost(element, "post-1");
    notify(observers[0], element, true);
    notify(observers[1], element, true);

    stopObserving();

    expect(store.isPostIdNear("post-1")).toBe(false);
    expect(store.isPostIdVisible("post-1")).toBe(false);
  });

  it("treats every post as visible when IntersectionObserver is missing", () => {
    vi.stubGlobal("IntersectionObserver", undefined as never);
    const store = createFeedVisiblePostIdsStore();

    store.observePost(createElement(), "post-1");

    expect(store.isPostIdNear("post-1")).toBe(true);
    expect(store.isPostIdVisible("post-1")).toBe(true);
  });
});
