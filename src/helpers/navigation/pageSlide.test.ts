import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isRightOverFeed,
  setPageStage,
  settlePageSlide,
  slidePageIn,
  slidePageOut,
  takeInAppBack,
  underPageTransform
} from "@/helpers/navigation/pageSlide";

let finish: (() => void)[] = [];
let isPhone = true;
let isReduced = false;
const historyState = { idx: 1 };

const page = () => {
  const attributes = new Set<string>();

  return {
    animate: () => {
      const animation = { cancel: vi.fn(), finished: Promise.resolve() };
      animation.finished = new Promise<void>((resolve) => {
        finish.push(resolve);
      });

      return animation;
    },
    attributes,
    style: {} as Record<string, string>,
    toggleAttribute: (name: string, isOn: boolean) => {
      if (isOn) {
        attributes.add(name);
      } else {
        attributes.delete(name);
      }
    }
  };
};

const stageOf = () => {
  const overlay = page();
  const under = page();

  return {
    overlay,
    stage: { overlayEl: overlay, underEl: under } as never,
    under
  };
};

const settle = async (): Promise<void> => {
  for (const done of finish.splice(0)) {
    done();
  }

  await vi.advanceTimersByTimeAsync(0);
};

describe("pageSlide", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    finish = [];
    isPhone = true;
    isReduced = false;
    historyState.idx = 1;
    const matchMedia = (query: string) => ({
      matches: /reduce/.test(query) ? isReduced : isPhone
    });
    vi.stubGlobal("Element", { prototype: { animate: () => undefined } });
    vi.stubGlobal("document", { visibilityState: "visible" });
    vi.stubGlobal("getComputedStyle", () => ({ transform: "none" }));
    vi.stubGlobal("window", {
      getComputedStyle: () => ({ getPropertyValue: () => "" }),
      history: { state: historyState },
      matchMedia,
      setTimeout: globalThis.setTimeout
    });
  });

  afterEach(() => {
    settlePageSlide();
    setPageStage(null);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the feed underneath only while the page moves", async () => {
    const { stage, under } = stageOf();
    setPageStage(stage);
    slidePageIn(stage);
    expect(under.attributes.has("data-under-page")).toBe(true);

    await settle();
    expect(under.attributes.has("data-under-page")).toBe(false);
  });

  it("goes back once the page is off the feed, however often it is asked", async () => {
    const { stage } = stageOf();
    setPageStage(stage);
    slidePageIn(stage);
    await settle();

    const goBack = vi.fn();
    slidePageOut(goBack);
    slidePageOut(goBack);
    expect(goBack).not.toHaveBeenCalled();

    await settle();
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it("turns around half way in", async () => {
    const { stage } = stageOf();
    setPageStage(stage);
    slidePageIn(stage);
    const goBack = vi.fn();
    slidePageOut(goBack);
    expect(goBack).not.toHaveBeenCalled();

    await settle();
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it("does not go back when another page came in between", async () => {
    const { stage } = stageOf();
    setPageStage(stage);
    slidePageIn(stage);
    await settle();

    const goBack = vi.fn();
    slidePageOut(goBack);
    settlePageSlide();
    await settle();
    expect(goBack).not.toHaveBeenCalled();
  });

  it("goes back at once from a page over a page", async () => {
    const { stage } = stageOf();
    setPageStage(stage);
    slidePageIn(stage);
    await settle();
    historyState.idx = 2;
    expect(isRightOverFeed()).toBe(false);

    const goBack = vi.fn();
    slidePageOut(goBack);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(takeInAppBack()).toBe(true);
    expect(takeInAppBack()).toBe(false);
  });

  it("does not move on a computer or against the reader's wish", () => {
    const { stage, under } = stageOf();
    setPageStage(stage);

    for (const change of [
      () => {
        isPhone = false;
      },
      () => {
        isPhone = true;
        isReduced = true;
      }
    ]) {
      change();
      slidePageIn(stage);
      expect(under.attributes.size).toBe(0);
      const goBack = vi.fn();
      slidePageOut(goBack);
      expect(goBack).toHaveBeenCalledTimes(1);
    }
  });

  it("moves the lower page back as the upper one leaves", () => {
    expect(underPageTransform(0)).toBe("translate3d(-22%, 0, 0)");
    expect(underPageTransform(0.5)).toBe("translate3d(-11%, 0, 0)");
    expect(underPageTransform(1)).toMatch(/^translate3d\(-?0%, 0, 0\)$/);
  });
});
