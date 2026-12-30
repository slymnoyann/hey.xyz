import { lazy, memo, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import SidebarIntroCardsPlaceholder from "./SidebarIntroCardsPlaceholder";

const SidebarIntroCardsContent = lazy(
  () => import("./SidebarIntroCardsContent")
);

const isLeaderboardPath = (pathname: string): boolean =>
  pathname === "/leaderboard" ||
  pathname.startsWith("/social-payment/leaderboard");

/**
 * Cold boot defers the right-rail cards until idle so initial LCP/TBT stays
 * lean. Once mounted in the session, client route transitions skip the 2-second
 * placeholder delay instead of flashing empty sidebar boxes on every page.
 */
let hasMountedSidebarIntroCards = false;

const SidebarIntroCards = () => {
  const { pathname } = useLocation();
  const [shouldMount, setShouldMount] = useState(
    () => hasMountedSidebarIntroCards || isLeaderboardPath(pathname)
  );

  useEffect(() => {
    if (shouldMount) {
      hasMountedSidebarIntroCards = true;
      return;
    }

    if (isLeaderboardPath(pathname)) {
      hasMountedSidebarIntroCards = true;
      setShouldMount(true);
      return;
    }

    return scheduleIdle(
      () => {
        hasMountedSidebarIntroCards = true;
        setShouldMount(true);
      },
      {
        delayMs: 2000,
        timeoutMs: 4000
      }
    );
  }, [pathname, shouldMount]);

  if (!shouldMount) {
    return <SidebarIntroCardsPlaceholder />;
  }

  return (
    <Suspense fallback={<SidebarIntroCardsPlaceholder />}>
      <SidebarIntroCardsContent />
    </Suspense>
  );
};

export default memo(SidebarIntroCards);
