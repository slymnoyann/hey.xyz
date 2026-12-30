import { PAGE_SIDEBAR_VISIBLE_QUERY } from "@/components/Shared/layoutShell";
import { useMediaQuery } from "@/hooks/browserHooks";

const useShouldInjectSidebarIntroCardsInFeed = (): boolean => {
  const isSidebarVisible = useMediaQuery(PAGE_SIDEBAR_VISIBLE_QUERY);

  return !isSidebarVisible;
};

export default useShouldInjectSidebarIntroCardsInFeed;
