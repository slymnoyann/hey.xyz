import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listeners = new Map<string, () => void>();
const contexts: { resume: () => Promise<void>; state: string }[] = [];
const tones = vi.fn();

class FakeAudioContext {
  currentTime = 0;
  destination = {};
  state = "suspended";

  constructor() {
    contexts.push(this);
  }

  createGain() {
    return {
      connect: vi.fn(),
      gain: { exponentialRampToValueAtTime: vi.fn(), setValueAtTime: vi.fn() }
    };
  }

  createOscillator() {
    return {
      connect: vi.fn(),
      frequency: { setValueAtTime: vi.fn() },
      start: tones,
      stop: vi.fn(),
      type: ""
    };
  }

  async resume() {
    this.state = "running";
  }
}

const load = async (browser: object) => {
  vi.stubGlobal("navigator", browser);
  vi.stubGlobal("window", {
    AudioContext: FakeAudioContext,
    addEventListener: (type: string, listener: () => void) => {
      listeners.set(type, listener);
    },
    clearTimeout,
    removeEventListener: (type: string) => {
      listeners.delete(type);
    },
    setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms)
  });

  return import("./playNotificationChime");
};

const tap = () => listeners.get("click")?.();

const CHROMIUM = { userAgentData: {} };
const SAFARI = {};

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  listeners.clear();
  contexts.length = 0;
  tones.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("armNotificationAudioUnlock", () => {
  it("never sets up sound inside the tap itself", async () => {
    for (const browser of [CHROMIUM, SAFARI]) {
      vi.resetModules();
      const { armNotificationAudioUnlock } = await load(browser);
      armNotificationAudioUnlock();
      tap();

      expect(contexts).toHaveLength(0);
    }
  });

  it("sets it up within the second Safari still counts as the tap", async () => {
    const { armNotificationAudioUnlock } = await load(SAFARI);
    armNotificationAudioUnlock();
    tap();
    tap();
    await vi.advanceTimersByTimeAsync(999);

    expect(contexts).toHaveLength(1);
    expect(contexts[0].state).toBe("running");
  });

  it("waits for the first chime where any earlier tap is enough", async () => {
    const { armNotificationAudioUnlock, playNotificationChime } =
      await load(CHROMIUM);
    armNotificationAudioUnlock();
    tap();
    await vi.advanceTimersByTimeAsync(5000);

    expect(contexts).toHaveLength(0);
    expect(await playNotificationChime()).toBe(true);
    expect(contexts).toHaveLength(1);
    expect(tones).toHaveBeenCalled();
  });

  it("plays a chime that came before the first tap", async () => {
    const { armNotificationAudioUnlock, requestNotificationChime } =
      await load(CHROMIUM);
    armNotificationAudioUnlock();
    await requestNotificationChime();

    expect(tones).not.toHaveBeenCalled();

    tap();
    await vi.advanceTimersByTimeAsync(999);

    expect(tones).toHaveBeenCalled();
  });
});
