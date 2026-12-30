import { useEffect } from "react";
import { isTypingContext } from "@/helpers/isTypingContext";
import { openLoginModal } from "@/helpers/openLoginModal";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const useGlobalComposeKeyboardShortcut = (): void => {
  const { currentAccount } = useAccountStore();
  const { openComposeModal, show: showComposeModal } = useNewPostModalStore();
  const { routeComposerFeed, routeComposerGroup } = useComposerRouteFeedStore();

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

      if (event.key.toLowerCase() !== "n") {
        return;
      }

      event.preventDefault();

      if (!currentAccount) {
        openLoginModal();
        return;
      }

      if (showComposeModal) {
        return;
      }

      openComposeModal(
        routeComposerFeed
          ? { feed: routeComposerFeed, group: routeComposerGroup }
          : undefined
      );

      try {
        umami.track("keyboard_open_composer");
      } catch {
        //
      }
    };

    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, [
    currentAccount,
    openComposeModal,
    routeComposerFeed,
    routeComposerGroup,
    showComposeModal
  ]);
};

export default useGlobalComposeKeyboardShortcut;
