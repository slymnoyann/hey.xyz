import { useCallback, useState } from "react";

const RECENT_EMOJIS_STORAGE_KEY = "hey:recent-emojis:v2";
const MAX_RECENT_EMOJIS = 48;

const readRecentEmojis = (): string[] => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(RECENT_EMOJIS_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
};

const useRecentEmojis = () => {
  const [recentEmojiChars, setRecentEmojiChars] =
    useState<string[]>(readRecentEmojis);

  const addRecentEmoji = useCallback((emoji: string) => {
    setRecentEmojiChars((current) => {
      const next = [emoji, ...current.filter((item) => item !== emoji)].slice(
        0,
        MAX_RECENT_EMOJIS
      );

      try {
        window.localStorage.setItem(
          RECENT_EMOJIS_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        //
      }

      return next;
    });
  }, []);

  return {
    addRecentEmoji,
    recentEmojiChars
  };
};

export default useRecentEmojis;
