import {
  hasUserMediaGesture,
  markUserMediaGesture
} from "@/helpers/userMediaGesture";

/**
 * Setting up the AudioContext holds the main thread for ~140ms. Inside the tap
 * it froze the first tap of every visit, whatever that tap was for. This is
 * past the tap's own work, and still inside the second for which Safari counts
 * a timer as part of the tap that set it.
 */
const AFTER_TAP_MS = 900;

/**
 * Chromium lets a page start sound at any time once it has been tapped, so the
 * context can wait for the first chime. Most visits never have one.
 */
const startsSoundAfterAnyTap = (): boolean => "userAgentData" in navigator;

let audioContext: AudioContext | null = null;
let isUnlockArmed = false;
let hasPendingChime = false;

const getAudioContextConstructor = (): typeof AudioContext | undefined => {
  if (typeof window === "undefined") {
    return undefined;
  }

  return (
    window.AudioContext ||
    (
      window as Window & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext
  );
};

const getAudioContext = (allowCreate: boolean): AudioContext | null => {
  if (audioContext) {
    return audioContext;
  }

  if (!allowCreate) {
    return null;
  }

  const AudioContextConstructor = getAudioContextConstructor();

  if (!AudioContextConstructor) {
    return null;
  }

  audioContext = new AudioContextConstructor();
  return audioContext;
};

const playTone = (
  context: AudioContext,
  frequency: number,
  startAt: number,
  durationSeconds: number,
  peakGain: number
) => {
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.015);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSeconds);

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + durationSeconds + 0.02);
};

const playChimeNow = (context: AudioContext): void => {
  const now = context.currentTime;
  playTone(context, 880, now, 0.18, 0.22);
  playTone(context, 1318.5, now + 0.1, 0.24, 0.18);
};

const flushPendingChime = (): void => {
  if (!hasPendingChime) {
    return;
  }

  const context = getAudioContext(false);

  if (!context || context.state !== "running") {
    return;
  }

  hasPendingChime = false;
  playChimeNow(context);
};

const unlockNotificationAudio = async (): Promise<void> => {
  const context = getAudioContext(true);

  if (!context) {
    return;
  }

  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      return;
    }
  }

  flushPendingChime();
};

export const armNotificationAudioUnlock = (): (() => void) => {
  if (typeof window === "undefined" || isUnlockArmed) {
    return () => undefined;
  }

  isUnlockArmed = true;

  let creationTimer = 0;

  const handleUnlock = () => {
    markUserMediaGesture();

    if (audioContext) {
      void unlockNotificationAudio();
      return;
    }

    if (creationTimer || (startsSoundAfterAnyTap() && !hasPendingChime)) {
      return;
    }

    creationTimer = window.setTimeout(() => {
      creationTimer = 0;
      void unlockNotificationAudio();
    }, AFTER_TAP_MS);
  };

  // Not pointerdown/touchend: those also fire for a scroll. A tap or a key
  // press is a valid unlock gesture in every browser.
  window.addEventListener("click", handleUnlock, { passive: true });
  window.addEventListener("keydown", handleUnlock);

  return () => {
    window.clearTimeout(creationTimer);
    window.removeEventListener("click", handleUnlock);
    window.removeEventListener("keydown", handleUnlock);
    isUnlockArmed = false;
  };
};

export const playNotificationChime = async (): Promise<boolean> => {
  const context = getAudioContext(hasUserMediaGesture());

  if (!context) {
    hasPendingChime = true;
    return false;
  }

  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      hasPendingChime = true;
      return false;
    }
  }

  if (context.state !== "running") {
    hasPendingChime = true;
    return false;
  }

  hasPendingChime = false;
  playChimeNow(context);
  return true;
};

export const requestNotificationChime = async (): Promise<void> => {
  const didPlay = await playNotificationChime();

  if (!didPlay) {
    hasPendingChime = true;
  }
};
