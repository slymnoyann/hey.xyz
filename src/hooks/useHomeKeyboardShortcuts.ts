import { startTransition, useEffect } from "react";
import { HomeFeedType } from "@/data/enums";
import { bumpVisibleHomeFeedSoftRefresh } from "@/helpers/bumpVisibleHomeFeedSoftRefresh";
import { isTypingContext } from "@/helpers/isTypingContext";
import { FEED_POST_ID_ATTR } from "@/helpers/scroll/feedScrollDom";
import { useHomePinnedFeedTabs } from "@/hooks/useHomePinnedFeedTabs";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";

const TAB_BY_KEY: Record<string, HomeFeedType> = {
  "1": HomeFeedType.FOLLOWING,
  "2": HomeFeedType.HIGHLIGHTS
};

const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

const focusByDirection = (delta: 1 | -1): void => {
  const cards = Array.from(
    document.querySelectorAll<HTMLElement>(`[${FEED_POST_ID_ATTR}]`)
  ).filter((el) => !el.closest("[hidden]") && el.offsetParent !== null);

  if (cards.length === 0) {
    return;
  }

  const focused = document.activeElement as HTMLElement | null;
  let currentIndex = -1;

  if (focused) {
    currentIndex = cards.findIndex(
      (card) => card === focused || card.contains(focused)
    );
  }

  if (currentIndex === -1) {
    const viewportTop = 0;
    currentIndex = cards.findIndex((card) => {
      const rect = card.getBoundingClientRect();
      return rect.bottom > viewportTop && rect.top < window.innerHeight;
    });
    if (currentIndex === -1) {
      currentIndex = 0;
    }
  }

  const nextIndex = Math.min(
    cards.length - 1,
    Math.max(0, currentIndex + delta)
  );
  const next = cards[nextIndex];
  if (next) {
    const hadFocusedCard = currentIndex >= 0;
    next.focus({ preventScroll: false });
    next.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: hadFocusedCard ? "start" : "nearest"
    });
  }
};

const useHomeKeyboardShortcuts = (): void => {
  const { feedType, setFeedType, activeGroupAddress } = useHomeTabStore();
  const pinnedGroups = useHomePinnedFeedTabs();

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.repeat) {
        return;
      }
      if (isTypingContext(event.target)) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();
      const tabFromKey = TAB_BY_KEY[event.key];

      if (tabFromKey && tabFromKey !== feedType) {
        event.preventDefault();
        startTransition(() => {
          setFeedType(tabFromKey);
        });
        try {
          umami.track("home_keyboard_tab_switch", { tab: tabFromKey });
        } catch {
          //
        }
        return;
      }

      if (event.key === "Enter") {
        const focused = document.activeElement;

        if (!(focused instanceof HTMLElement)) {
          return;
        }

        const card = focused.closest(`[${FEED_POST_ID_ATTR}]`);

        if (card instanceof HTMLElement) {
          event.preventDefault();
          card.click();
        }

        return;
      }

      if (key === "r") {
        event.preventDefault();
        const pinned =
          pinnedGroups.find((group) => group.address === activeGroupAddress) ??
          null;
        bumpVisibleHomeFeedSoftRefresh({
          activeGroupAddress,
          feedType,
          groupFeedAddress: pinned?.kind === "group" ? pinned.feedAddress : null
        });
        try {
          umami.track("home_keyboard_refresh", {
            tab: activeGroupAddress ?? feedType
          });
        } catch {
          //
        }
        return;
      }

      if (key === "j" || key === "k") {
        event.preventDefault();
        focusByDirection(key === "j" ? 1 : -1);
      }
    };

    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, [activeGroupAddress, feedType, pinnedGroups, setFeedType]);
};

export default useHomeKeyboardShortcuts;
