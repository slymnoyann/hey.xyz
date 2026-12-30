import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  applyPreferredVolumeToVideo,
  getPreferredPlaybackVolume,
  MIN_AUDIBLE_VOLUME,
  useVideoPlaybackPreferencesStore
} from "@/store/persisted/useVideoPlaybackPreferencesStore";

interface ReelsVideoSessionValue {
  bufferedEnd: number;
  currentTime: number;
  duration: number;
  hasVideo: boolean;
  isMuted: boolean;
  isPlaying: boolean;
  /** Effective level shown on the slider (0 when muted). */
  playbackVolume: number;
  playbackRate: number;
  registerVideo: (video: HTMLVideoElement | null) => void;
  seekBy: (deltaSeconds: number) => void;
  seekTo: (time: number) => void;
  setPlaybackRate: (rate: number) => void;
  setPlaybackVolume: (volume: number) => void;
  toggleMute: () => void;
  togglePlay: () => void;
  /** Last audible preference (0.01–1), kept while muted. */
  volume: number;
  wasAutoMuted: boolean;
}

const ReelsVideoSessionContext = createContext<ReelsVideoSessionValue | null>(
  null
);

const readBufferedEnd = (video: HTMLVideoElement): number => {
  const { buffered, currentTime } = video;

  if (!buffered || buffered.length === 0) {
    return 0;
  }

  for (let index = buffered.length - 1; index >= 0; index -= 1) {
    const start = buffered.start(index);
    const end = buffered.end(index);

    if (currentTime >= start - 0.5 && currentTime <= end + 0.5) {
      return end;
    }
  }

  return buffered.end(buffered.length - 1);
};

interface ReelsVideoSessionProviderProps {
  children: ReactNode;
  isActive: boolean;
  /** One-shot seek before first play (feed→Reels handoff). */
  initialPlaybackTime?: number | null;
  onAspectRatioChange?: (ratio: number) => void;
  onInitialPlaybackTimeApplied?: () => void;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
}

export const ReelsVideoSessionProvider = ({
  children,
  isActive,
  initialPlaybackTime = null,
  onAspectRatioChange,
  onInitialPlaybackTimeApplied,
  playbackRate: controlledPlaybackRate,
  onPlaybackRateChange
}: ReelsVideoSessionProviderProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingInitialTimeRef = useRef<number | null>(null);
  const onInitialPlaybackTimeAppliedRef = useRef(onInitialPlaybackTimeApplied);
  const onAspectRatioChangeRef = useRef(onAspectRatioChange);
  const [hasVideo, setHasVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [wasAutoMuted, setWasAutoMuted] = useState(false);
  const [uncontrolledRate, setUncontrolledRate] = useState(1);

  const playbackRate = controlledPlaybackRate ?? uncontrolledRate;

  onInitialPlaybackTimeAppliedRef.current = onInitialPlaybackTimeApplied;
  onAspectRatioChangeRef.current = onAspectRatioChange;

  useEffect(() => {
    if (
      typeof initialPlaybackTime === "number" &&
      Number.isFinite(initialPlaybackTime) &&
      initialPlaybackTime > 0
    ) {
      pendingInitialTimeRef.current = initialPlaybackTime;
    }
  }, [initialPlaybackTime]);

  const preferredMuted = useVideoPlaybackPreferencesStore().isMuted;
  const preferredVolume = useVideoPlaybackPreferencesStore().volume;
  const setMuted = useVideoPlaybackPreferencesStore().setMuted;
  const setVolume = useVideoPlaybackPreferencesStore().setVolume;
  const isMuted = preferredMuted || preferredVolume < MIN_AUDIBLE_VOLUME;

  const setPlaybackRate = useCallback(
    (rate: number) => {
      if (onPlaybackRateChange) {
        onPlaybackRateChange(rate);
      } else {
        setUncontrolledRate(rate);
      }

      if (videoRef.current) {
        videoRef.current.playbackRate = rate;
      }
    },
    [onPlaybackRateChange]
  );

  const playWithSoundPreference = useCallback(
    async (video: HTMLVideoElement) => {
      applyPreferredVolumeToVideo(video);
      video.playbackRate = playbackRate;

      try {
        await video.play();
        setWasAutoMuted(false);
      } catch {
        // Browsers may block unmuted autoplay; keep playing muted as fallback.
        video.muted = true;
        setWasAutoMuted(true);
        try {
          await video.play();
        } catch {
          // Ignore remaining autoplay failures.
        }
      }
    },
    [playbackRate]
  );

  const reportAspectRatio = useCallback((video: HTMLVideoElement) => {
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      onAspectRatioChangeRef.current?.(video.videoWidth / video.videoHeight);
    }
  }, []);

  const registerVideo = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;
      setHasVideo(Boolean(video));

      if (!video) {
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        setBufferedEnd(0);
        return;
      }

      applyPreferredVolumeToVideo(video);
      video.playbackRate = playbackRate;
      setIsPlaying(!video.paused);
      setCurrentTime(video.currentTime || 0);
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setBufferedEnd(readBufferedEnd(video));
      reportAspectRatio(video);
    },
    [playbackRate, reportAspectRatio]
  );

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime || 0);
      setBufferedEnd(readBufferedEnd(video));
    };
    const handleProgress = () => {
      setBufferedEnd(readBufferedEnd(video));
    };
    const handleLoaded = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setCurrentTime(video.currentTime || 0);
      setBufferedEnd(readBufferedEnd(video));
      reportAspectRatio(video);
    };
    const handleVolume = () => {
      if (video.muted || video.volume < MIN_AUDIBLE_VOLUME) {
        setMuted(true);
        return;
      }

      setWasAutoMuted(false);
      setVolume(video.volume);
    };

    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("progress", handleProgress);
    video.addEventListener("loadedmetadata", handleLoaded);
    video.addEventListener("durationchange", handleLoaded);
    video.addEventListener("volumechange", handleVolume);

    return () => {
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("progress", handleProgress);
      video.removeEventListener("loadedmetadata", handleLoaded);
      video.removeEventListener("durationchange", handleLoaded);
      video.removeEventListener("volumechange", handleVolume);
    };
  }, [hasVideo, reportAspectRatio, setMuted, setVolume]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    applyPreferredVolumeToVideo(video);
    if (!preferredMuted && preferredVolume >= MIN_AUDIBLE_VOLUME) {
      setWasAutoMuted(false);
    }
  }, [preferredMuted, preferredVolume, hasVideo]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.playbackRate = playbackRate;
  }, [playbackRate, hasVideo]);

  const applyPendingInitialTime = useCallback((video: HTMLVideoElement) => {
    const pending = pendingInitialTimeRef.current;

    if (pending == null || pending <= 0) {
      return;
    }

    const target = Math.min(pending, video.duration || pending);
    video.currentTime = target;
    setCurrentTime(target);
    pendingInitialTimeRef.current = null;
    onInitialPlaybackTimeAppliedRef.current?.();
  }, []);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (!isActive) {
      video.pause();
      return;
    }

    const play = () => {
      applyPendingInitialTime(video);
      reportAspectRatio(video);
      void playWithSoundPreference(video);
    };

    if (video.readyState >= 1) {
      play();
      return;
    }

    const handleLoadedMetadata = () => {
      play();
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
    };
  }, [
    isActive,
    hasVideo,
    playWithSoundPreference,
    applyPendingInitialTime,
    reportAspectRatio
  ]);

  useEffect(() => {
    return () => {
      videoRef.current?.pause();
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (video.paused) {
      void playWithSoundPreference(video);
      return;
    }

    video.pause();
  }, [playWithSoundPreference]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (video.muted || video.volume < MIN_AUDIBLE_VOLUME) {
      const volume = Math.max(
        MIN_AUDIBLE_VOLUME,
        getPreferredPlaybackVolume() || preferredVolume
      );
      setVolume(volume);
      setWasAutoMuted(false);
      video.muted = false;
      video.volume = volume;
      return;
    }

    setMuted(true);
    video.muted = true;
  }, [preferredVolume, setMuted, setVolume]);

  const setPlaybackVolume = useCallback(
    (nextVolume: number) => {
      const video = videoRef.current;
      setVolume(nextVolume);

      if (!video) {
        return;
      }

      if (nextVolume < MIN_AUDIBLE_VOLUME) {
        video.muted = true;
        video.volume = 0;
        return;
      }

      setWasAutoMuted(false);
      video.muted = false;
      video.volume = nextVolume;
    },
    [setVolume]
  );

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;

    if (!video || !Number.isFinite(time)) {
      return;
    }

    const clamped = Math.min(Math.max(time, 0), video.duration || time);
    video.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const seekBy = useCallback((deltaSeconds: number) => {
    const video = videoRef.current;

    if (!video || !Number.isFinite(deltaSeconds)) {
      return;
    }

    const maxTime = Number.isFinite(video.duration) ? video.duration : 0;
    const next = Math.min(
      Math.max((video.currentTime || 0) + deltaSeconds, 0),
      maxTime || Math.max((video.currentTime || 0) + deltaSeconds, 0)
    );
    video.currentTime = next;
    setCurrentTime(next);
  }, []);

  const playbackVolume = isMuted ? 0 : preferredVolume;

  const value = useMemo(
    () => ({
      bufferedEnd,
      currentTime,
      duration,
      hasVideo,
      isMuted,
      isPlaying,
      playbackRate,
      playbackVolume,
      registerVideo,
      seekBy,
      seekTo,
      setPlaybackRate,
      setPlaybackVolume,
      toggleMute,
      togglePlay,
      volume: preferredVolume,
      wasAutoMuted
    }),
    [
      bufferedEnd,
      currentTime,
      duration,
      hasVideo,
      isMuted,
      isPlaying,
      playbackRate,
      playbackVolume,
      preferredVolume,
      registerVideo,
      seekBy,
      seekTo,
      setPlaybackRate,
      setPlaybackVolume,
      toggleMute,
      togglePlay,
      wasAutoMuted
    ]
  );

  return (
    <ReelsVideoSessionContext.Provider value={value}>
      {children}
    </ReelsVideoSessionContext.Provider>
  );
};

export const useOptionalReelsVideoSession =
  (): ReelsVideoSessionValue | null => {
    return useContext(ReelsVideoSessionContext);
  };
