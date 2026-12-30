import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

const DEFAULT_VOLUME = 0.3;
const MIN_AUDIBLE_VOLUME = 0.01;

const clampVolume = (volume: number): number => {
  if (!Number.isFinite(volume)) {
    return DEFAULT_VOLUME;
  }

  return Math.min(1, Math.max(0, volume));
};

interface State {
  /** Last audible level (0.01–1). Kept when muted so unmute restores it. */
  volume: number;
  isMuted: boolean;
  setMuted: (isMuted: boolean) => void;
  /** Persist slider/mute changes. `0` means muted. */
  setVolume: (volume: number) => void;
}

const {
  store: videoPlaybackPreferencesStore,
  useStore: useVideoPlaybackPreferencesStore
} = createPersistedTrackedStore<State>(
  (set) => ({
    isMuted: false,
    setMuted: (isMuted) => set(() => ({ isMuted })),
    setVolume: (nextVolume) => {
      const volume = clampVolume(nextVolume);

      if (volume < MIN_AUDIBLE_VOLUME) {
        set(() => ({ isMuted: true }));
        return;
      }

      set(() => ({
        isMuted: false,
        volume
      }));
    },
    volume: DEFAULT_VOLUME
  }),
  { name: Localstorage.VideoPlaybackPreferencesStore }
);

/** Effective Livepeer/HTML volume for the current preference. */
export const getPreferredPlaybackVolume = (): number => {
  const { isMuted, volume } = videoPlaybackPreferencesStore.getState();
  return isMuted ? 0 : volume;
};

export const applyPreferredVolumeToVideo = (video: HTMLVideoElement): void => {
  const { isMuted, volume } = videoPlaybackPreferencesStore.getState();
  const effectiveVolume = isMuted ? 0 : volume;

  video.muted = effectiveVolume < MIN_AUDIBLE_VOLUME;
  video.volume = effectiveVolume < MIN_AUDIBLE_VOLUME ? 0 : volume;
};

export {
  DEFAULT_VOLUME,
  MIN_AUDIBLE_VOLUME,
  useVideoPlaybackPreferencesStore,
  videoPlaybackPreferencesStore
};
