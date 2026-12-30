import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { openLoginModal } from "@/helpers/openLoginModal";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const useComposerShareIntentBootstrap = (): void => {
  const [searchParams] = useSearchParams();
  const shareIntentText = searchParams.get("text");
  const { currentAccount } = useAccountStore();
  const { openComposeModal, show: showComposeModal } = useNewPostModalStore();
  const { routeComposerFeed, routeComposerGroup } = useComposerRouteFeedStore();
  const consumedTextRef = useRef<string | null>(null);

  useEffect(() => {
    if (!shareIntentText) {
      return;
    }

    if (consumedTextRef.current === shareIntentText || showComposeModal) {
      return;
    }

    if (!currentAccount) {
      openLoginModal();
      return;
    }

    consumedTextRef.current = shareIntentText;

    openComposeModal(
      routeComposerFeed
        ? { feed: routeComposerFeed, group: routeComposerGroup }
        : undefined
    );

    try {
      umami.track("share_intent_open_composer");
    } catch {
      //
    }
  }, [
    currentAccount,
    openComposeModal,
    routeComposerFeed,
    routeComposerGroup,
    shareIntentText,
    showComposeModal
  ]);
};

export default useComposerShareIntentBootstrap;
