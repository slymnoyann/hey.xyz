import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState
} from "react";
import { useLocation } from "react-router";
import {
  PAGE_SIDEBAR_CLASS,
  PAGE_SIDEBAR_MIRROR_CLIP_CLASS,
  PAGE_SIDEBAR_SEARCH_CLASS
} from "@/components/Shared/layoutShell";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  SIDEBAR_SEARCH_CARD_CLASS,
  SIDEBAR_SEARCH_WELL_CLASS
} from "@/helpers/surfaceLayers";
import { useMediaQuery } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { usePreserveScrollOnNestedFocus } from "@/hooks/usePreserveScrollOnNestedFocus";
import { useSidebarScrollMirror } from "@/hooks/useSidebarScrollMirror";

const Search = lazy(() =>
  optionalImport(() => import("@/components/Shared/Search"))
);

interface PageSidebarProps {
  authButtons: ReactNode;
  hideSearch?: boolean;
  sidebar: ReactNode;
}

const SearchMountPlaceholder = ({
  label,
  onActivate
}: {
  label: string;
  onActivate: () => void;
}) => (
  <div className={SIDEBAR_SEARCH_CARD_CLASS}>
    <button
      aria-label={label}
      className={cn(
        "flex min-h-11 w-full items-center gap-2 pr-2 pl-3.5 text-left text-base text-text-secondary leading-snug",
        FOCUS_RING_CLASS,
        SIDEBAR_SEARCH_WELL_CLASS
      )}
      onClick={() => {
        hapticSelection();
        onActivate();
      }}
      onFocus={onActivate}
      type="button"
    >
      <MagnifyingGlassIcon aria-hidden className="size-icon-lg shrink-0" />
      {label}
    </button>
  </div>
);

const SearchFallback = () => (
  <div className={SIDEBAR_SEARCH_CARD_CLASS}>
    <div
      aria-hidden
      className={cn("min-h-11 w-full", SIDEBAR_SEARCH_WELL_CLASS)}
    />
  </div>
);

const DeferredSidebarSearch = ({
  immediate = false
}: {
  immediate?: boolean;
}) => {
  const { t } = useLocale();
  const [shouldMount, setShouldMount] = useState(immediate);
  const searchLabel = t("sidebar.searchPlaceholder");

  useEffect(() => {
    if (shouldMount) {
      return;
    }

    return scheduleIdle(() => setShouldMount(true), { timeoutMs: 1500 });
  }, [shouldMount]);

  if (!shouldMount) {
    return (
      <SearchMountPlaceholder
        label={searchLabel}
        onActivate={() => setShouldMount(true)}
      />
    );
  }

  return (
    <Suspense fallback={<SearchFallback />}>
      <Search />
    </Suspense>
  );
};

const PageSidebarDesktop = ({
  authButtons,
  hideSearch = false,
  sidebar
}: PageSidebarProps) => {
  const { pathname } = useLocation();
  const isDetailOverlay = resolveDetailOverlayPortContent(pathname) != null;
  const feedScrollRef = useActiveScrollContainerRef();
  const clipRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const searchRootRef = useRef<HTMLDivElement>(null);

  useSidebarScrollMirror(feedScrollRef, clipRef, contentRef);
  usePreserveScrollOnNestedFocus(
    hideSearch ? null : feedScrollRef,
    searchRootRef
  );

  return (
    <aside className={PAGE_SIDEBAR_CLASS}>
      {hideSearch ? null : (
        <div className={PAGE_SIDEBAR_SEARCH_CLASS} ref={searchRootRef}>
          <DeferredSidebarSearch immediate={isDetailOverlay} />
        </div>
      )}
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        <div
          className={cn(
            PAGE_SIDEBAR_MIRROR_CLIP_CLASS,
            !hideSearch &&
              "[mask-image:linear-gradient(to_bottom,transparent_0,black_24px,black_calc(100%-24px),transparent_100%)]"
          )}
          ref={clipRef}
        >
          <div
            className={cn(
              "flex flex-col gap-y-4 pb-8",
              hideSearch ? "pt-2.5" : "pt-4"
            )}
            ref={contentRef}
          >
            {authButtons}
            {sidebar}
          </div>
        </div>
      </div>
    </aside>
  );
};

const PageSidebar = (props: PageSidebarProps) => {
  // Same breakpoint as PAGE_SIDEBAR_CLASS (`min-[1108px]:flex`). Returning null
  // below it skips `useLocation`, `useSidebarScrollMirror` scroll listeners,
  // and sidebar card mounts on phones and tablets.
  const isSidebarVisible = useMediaQuery("(min-width: 1108px)");

  if (!isSidebarVisible) {
    return null;
  }

  return <PageSidebarDesktop {...props} />;
};

export default memo(PageSidebar);
