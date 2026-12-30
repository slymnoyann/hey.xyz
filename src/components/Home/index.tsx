import { lazy, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { PullToRefreshSlot } from "@/components/Shared/PullToRefreshIndicator";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { DEFAULT_OG_IMAGE } from "@/data/constants";
import { readFirstSteps } from "@/helpers/firstSteps";
import { buildHomeJsonLd } from "@/helpers/seo/buildJsonLd";
import useClearHeyPrerenderWhenReady from "@/hooks/useClearHeyPrerenderWhenReady";
import { useHomeFeedTabFromUrl } from "@/hooks/useHomeFeedTabFromUrl";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import HomeComposePrompt from "./HomeComposePrompt";
import HomeFeedHeader from "./HomeFeedHeader";
import HomeFeedPanels from "./HomeFeedPanels";

const FirstStepsModal = lazy(() => import("./FirstStepsModal"));

const Home = () => {
  useHomeFeedTabFromUrl();
  const { currentAccount } = useAccountStore();
  const { t } = useLocale();
  const [searchParams] = useSearchParams();
  const isShareIntent = (searchParams.get("text") ?? "").trim() !== "";
  const isHomeVisible = useHomeKeepAliveVisible();
  useClearHeyPrerenderWhenReady(isHomeVisible);
  // Server markup (rendered or hydrating) is already on screen, like the
  // PHP prerender: it never rises in.
  const isHydrating = useIsHydrating();
  const [hadPrerenderOnMount] = useState(
    () => isHydrating || Boolean(document.querySelector("[data-hey-prerender]"))
  );
  const [allowEnterAnimation, setAllowEnterAnimation] = useState(
    () => !hadPrerenderOnMount
  );

  useEffect(() => {
    if (!isHomeVisible) {
      setAllowEnterAnimation(false);
    }
  }, [isHomeVisible]);

  return (
    <PageLayoutFeed
      canonicalPath="/"
      description={t("common.meta.defaultDescription")}
      enableEnterAnimation={
        isHomeVisible && allowEnterAnimation && !hadPrerenderOnMount
      }
      hideAuthButtons
      jsonLd={isShareIntent ? undefined : buildHomeJsonLd()}
      noFollow={isShareIntent}
      noIndex={isShareIntent}
      ogImage={DEFAULT_OG_IMAGE}
      skipMetaTags={!isHomeVisible}
      title={t("common.meta.defaultTitle")}
      twitterCard="summary_large_image"
    >
      <div className="space-y-0">
        <PullToRefreshSlot>
          <div className="contents" data-home-chrome="">
            <HomeFeedHeader />
            <HomeComposePrompt />
          </div>
          <DialogPresence>
            {currentAccount?.address &&
            readFirstSteps(currentAccount.address) ? (
              <Suspense fallback={null}>
                <FirstStepsModal />
              </Suspense>
            ) : null}
          </DialogPresence>
          <HomeFeedPanels />
        </PullToRefreshSlot>
      </div>
    </PageLayoutFeed>
  );
};

export default Home;
