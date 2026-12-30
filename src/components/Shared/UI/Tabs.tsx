import {
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import cn from "@/helpers/cn";
import { centerInRow } from "@/helpers/scroll/centerInRow";

interface TabDefinition {
  name: string;
  shortName?: string;
  type: string;
  suffix?: ReactNode;
  icon?: ReactNode;
  /** Renders a slim divider before this tab (scroll layouts). */
  dividerBefore?: boolean;
  /** Tighter max-width truncate for long labels (e.g. group names). */
  compactLabel?: boolean;
}

export interface TabsProps {
  tabs: TabDefinition[];
  active: string;
  setActive: (type: string) => void;
  layoutId: string;
  className?: string;
  activeVariant?: "pill" | "brand-underline";
  showScrollFade?: boolean;
  /** The surface the strip sits on, so the edge fade melts into it. */
  scrollFadeFromClass?: string;
  ariaLabel?: string;
  layout?: "scroll" | "stretch";
  stretchBelowLg?: boolean;
  stretchGridClassName?: string;
  size?: "sm" | "base" | "lg";
  stableTabMetrics?: boolean;
  compactShortNameUntilLg?: boolean;
  /** Always show shortName (or name) — denser bars with many tabs. */
  preferShortName?: boolean;
  /** Tighter padding/gaps for horizontally scrolling tab bars. */
  denseScroll?: boolean;
  /**
   * Scroll layout only: first N tabs each take 1/N of the visible tablist width
   * so extra tabs (e.g. pinned groups) start off-screen and require horizontal scroll.
   */
  viewportEqualTabCount?: number;
  /**
   * Scroll layout: tabs grow equally to fill the tablist, then overflow-x
   * once they cannot shrink below their label width.
   */
  flexFillTabs?: boolean;
  trailingSlot?: ReactNode;
  /** When true, trailing slot is shown on all breakpoints (default: lg+ only). */
  trailingAlwaysVisible?: boolean;
  disableUnderlineLayoutAnimation?: boolean;
  /** Hover/focus intent before a tab is activated (e.g. warm inactive feed queries). */
  onTabIntent?: (type: string) => void;
}

const STRETCH_GRID_COLS_CLASS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5"
};

const resolveStretchGridColsClass = (tabCount: number): string =>
  STRETCH_GRID_COLS_CLASS[Math.min(Math.max(tabCount, 1), 5)] ?? "grid-cols-4";

const Tabs = ({
  tabs,
  active,
  setActive,
  layoutId,
  className,
  activeVariant = "pill",
  showScrollFade = false,
  scrollFadeFromClass = "from-surface-chrome",
  ariaLabel,
  layout = "scroll",
  stretchBelowLg = false,
  stretchGridClassName,
  size = "sm",
  stableTabMetrics = false,
  compactShortNameUntilLg = false,
  preferShortName = false,
  denseScroll = false,
  viewportEqualTabCount,
  flexFillTabs = false,
  trailingSlot = null,
  trailingAlwaysVisible = false,
  onTabIntent
}: TabsProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  /**
   * One underline for the whole bar, measured on the active label. Painting a
   * per-tab `inset-x-0` bar made the indicator as wide as the tab column
   * (160px on a two-tab phone bar) while production showed a text-width bar;
   * measuring the label gives the text-width form everywhere and lets a single
   * element slide between tabs in 220ms.
   */
  const [underline, setUnderline] = useState<{
    left: number;
    width: number;
  } | null>(null);
  const usesMeasuredUnderline = activeVariant === "brand-underline";

  useLayoutEffect(() => {
    if (!usesMeasuredUnderline) {
      return;
    }

    const list = listRef.current;

    if (!list) {
      return;
    }

    const measure = (): void => {
      const label = list.querySelector<HTMLElement>(
        `[data-tab-type="${active}"] [data-tab-label]`
      );

      if (!label) {
        setUnderline(null);
        return;
      }

      const listRect = list.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();

      setUnderline({
        left: labelRect.left - listRect.left + list.scrollLeft,
        width: labelRect.width
      });
    };

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);

    // A fresh observer reports every observed element once, after layout and
    // before paint, so it does the first measurement too. A direct read here
    // forced a layout of the whole fresh page inside the commit (~34 ms on a
    // throttled phone). Watching the label as well catches the web font
    // swapping in, which changes the label's width but not the bar's — the
    // underline used to stay at the fallback font's width.
    if (observer) {
      observer.observe(list);

      const label = list.querySelector<HTMLElement>(
        `[data-tab-type="${active}"] [data-tab-label]`
      );

      if (label) {
        observer.observe(label);
      }
    } else {
      measure();
    }

    return () => {
      observer?.disconnect();
    };
  }, [active, usesMeasuredUnderline, tabs.length]);

  useLayoutEffect(() => {
    const list = listRef.current;

    if (!list || !flexFillTabs) {
      return;
    }

    const clearShift = (): void => {
      for (const node of list.querySelectorAll<HTMLElement>(
        "[data-tab-label]"
      )) {
        node.style.transform = "";
      }
    };

    // Equal-width tabs centre their label over a full-width underline. An
    // earlier pass translated every label to line the first one up with the
    // menu glyph, which left each label off-centre inside its own tab while
    // the underline stayed put — the "Discover sits left" wobble. Clear any
    // stale shift instead of applying one.
    clearShift();

    return () => clearShift();
  }, [flexFillTabs, tabs, active]);
  const isStretchLayout = layout === "stretch";
  const isResponsiveStretch = isStretchLayout && stretchBelowLg;
  const isScrollLayout = !isStretchLayout;
  const hasScrollFades = showScrollFade && isScrollLayout;
  /**
   * Each edge fade only paints while there is something to scroll to on that
   * side. Drawn unconditionally, the 32px trailing fade sat over the last tab
   * of a bar that fits: on a 375px phone "Tüm gönderiler" read "Tüm gönderile".
   */
  const [scrollEdges, setScrollEdges] = useState({ end: false, start: false });

  useLayoutEffect(() => {
    if (!hasScrollFades) {
      return;
    }

    const list = listRef.current;

    if (!list) {
      return;
    }

    const update = (): void => {
      const start = list.scrollLeft > 1;
      const end = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;

      setScrollEdges((previous) =>
        previous.start === start && previous.end === end
          ? previous
          : { end, start }
      );
    };

    update();
    list.addEventListener("scroll", update, { passive: true });
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resizeObserver?.observe(list);

    // Labels change width when the web font lands or the locale switches,
    // without the list itself resizing.
    for (const item of list.children) {
      resizeObserver?.observe(item);
    }

    return () => {
      list.removeEventListener("scroll", update);
      resizeObserver?.disconnect();
    };
  }, [hasScrollFades, tabs]);
  const isFlushStretchTabs = isStretchLayout || isResponsiveStretch;
  const stretchGridColsClass =
    stretchGridClassName ?? resolveStretchGridColsClass(tabs.length);
  const equalViewportShareCount =
    isScrollLayout &&
    !flexFillTabs &&
    typeof viewportEqualTabCount === "number" &&
    viewportEqualTabCount > 0
      ? viewportEqualTabCount
      : 0;
  const fillsViewportWithEqualTabs =
    isScrollLayout &&
    ((flexFillTabs && tabs.length > 0) ||
      (equalViewportShareCount > 0 && equalViewportShareCount >= tabs.length));
  const equalViewportShareStyle =
    equalViewportShareCount > 0
      ? ({
          flex: `0 0 calc(100% / ${equalViewportShareCount})`,
          maxWidth: `calc(100% / ${equalViewportShareCount})`,
          minWidth: `calc(100% / ${equalViewportShareCount})`
        } as const)
      : undefined;

  const handleTabActivate = useCallback(
    (type: string): void => {
      umami.track(`switch_${layoutId}`, { tab: type });
      setActive(type);
    },
    [layoutId, setActive]
  );

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }

    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || !list.contains(focused)) {
      return;
    }

    const focusedType = focused.getAttribute("data-tab-type");
    if (focusedType && focusedType !== active) {
      focused.blur();
    }
  }, [active]);

  useEffect(() => {
    if (!isScrollLayout) {
      return;
    }

    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-tab-type="${active}"]`
    );

    // The middle keeps the active tab clear of both fade masks; at the edge
    // "Flower" sat under the trailing "+" with no gradient covering it.
    if (activeEl) {
      centerInRow(activeEl);
    }
  }, [active, isScrollLayout, tabs.length]);

  const handleTabPointerDown = (event: MouseEvent<HTMLLIElement>): void => {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
  };

  const handleTabClick = (
    event: MouseEvent<HTMLLIElement>,
    type: string
  ): void => {
    handleTabActivate(type);
    event.currentTarget.blur();
  };

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLLIElement>, type: string): void => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleTabActivate(type);
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
      }

      event.preventDefault();
      const currentIndex = tabs.findIndex((tab) => tab.type === active);
      if (currentIndex < 0) {
        return;
      }

      const delta = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (currentIndex + delta + tabs.length) % tabs.length;
      const nextTab = tabs[nextIndex];
      if (!nextTab) {
        return;
      }

      handleTabActivate(nextTab.type);
      const list = listRef.current;
      const nextEl = list?.querySelector<HTMLElement>(
        `[data-tab-type="${nextTab.type}"]`
      );
      nextEl?.focus();
    },
    [active, handleTabActivate, tabs]
  );

  const isProminentSize = size === "lg" || size === "base";
  const stableTabTextClass = compactShortNameUntilLg
    ? "text-[clamp(0.875rem,2.5cqi,0.9375rem)] leading-tight font-sans [font-synthesis:none]"
    : "text-base leading-tight font-sans [font-synthesis:none]";
  const tabTextSizeClass =
    size === "lg" ? "text-lg" : size === "base" ? "text-base" : "text-sm";
  const stretchLabelTextClass =
    size === "lg"
      ? "text-lg leading-tight"
      : size === "base"
        ? "text-base leading-tight"
        : "text-sm leading-tight lg:text-sm";

  const tabList = (
    <ul
      aria-label={ariaLabel}
      className={cn(
        "relative mb-0 list-none",
        !isFlushStretchTabs &&
          (denseScroll || fillsViewportWithEqualTabs
            ? "scroll-px-5 gap-0 px-3"
            : "gap-1 sm:gap-2"),
        isResponsiveStretch
          ? cn(
              "grid w-full gap-x-0 overflow-x-visible lg:flex lg:w-auto lg:flex-nowrap lg:gap-2 lg:overflow-x-auto lg:overscroll-x-contain lg:[-ms-overflow-style:none] lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden",
              stretchGridColsClass
            )
          : isStretchLayout
            ? cn(
                "grid h-full min-h-11 w-full gap-0 overflow-x-visible",
                stretchGridColsClass
              )
            : cn(
                "flex min-w-0 flex-nowrap overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                denseScroll || fillsViewportWithEqualTabs
                  ? "gap-0 px-1"
                  : "gap-1 sm:gap-2"
              ),
        className
      )}
      ref={listRef}
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: native tablist
      role="tablist"
    >
      {usesMeasuredUnderline && underline && underline.width > 0 ? (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-0 left-0 z-raised h-[2.5px] rounded-full bg-brand-600 dark:bg-brand-500",
            "transition-[width,transform] duration-200 ease-standard",
            "motion-reduce:transition-none"
          )}
          style={{
            transform: `translateX(${underline.left}px)`,
            width: `${underline.width}px`
          }}
        />
      ) : null}
      {tabs.map((tab, tabIndex) => {
        const isActive = active === tab.type;
        const label = preferShortName ? (tab.shortName ?? tab.name) : tab.name;
        const usesEqualViewportShare = tabIndex < equalViewportShareCount;

        return (
          <li
            aria-selected={isActive}
            className={cn(
              "relative cursor-pointer outline-hidden transition-colors",
              tab.dividerBefore &&
                isScrollLayout &&
                "ml-1 border-border-default border-l pl-1",
              stableTabMetrics && !preferShortName
                ? stableTabTextClass
                : tabTextSizeClass,
              isResponsiveStretch
                ? cn(
                    "flex min-w-0 items-center justify-center overflow-x-clip rounded-none px-0",
                    stableTabMetrics
                      ? "min-h-11"
                      : isProminentSize
                        ? "min-h-11"
                        : "min-h-11 md:min-h-0 md:rounded-control md:py-1.5 lg:min-h-0 lg:shrink-0 lg:rounded-control lg:px-2.5 lg:py-1.5"
                  )
                : isStretchLayout
                  ? "flex h-full min-h-11 min-w-0 items-center justify-center overflow-x-clip rounded-none px-1"
                  : cn(
                      flexFillTabs
                        ? "flex min-w-max flex-1 items-center justify-center rounded-control px-1.5 py-1.5 sm:px-2.5"
                        : "flex shrink-0 items-center justify-center rounded-control",
                      !flexFillTabs &&
                        (denseScroll
                          ? usesEqualViewportShare
                            ? "min-h-11 px-1 py-1.5"
                            : tab.compactLabel
                              ? "min-h-11 px-3 py-1.5"
                              : "min-h-11 px-2 py-1.5"
                          : tab.compactLabel
                            ? "min-h-11 px-3 py-1.5"
                            : "px-2.5 py-1.5 sm:px-3")
                    ),
              // Feed headers (brand underline) set their names in bold: the
              // selected feed reads as a title, the others stay semibold and
              // grey. Pill tabs keep the lighter semibold.
              usesMeasuredUnderline &&
                "transition-colors duration-150 ease-standard hover:bg-surface-hover/50",
              stableTabMetrics && !preferShortName
                ? cn(
                    isActive
                      ? usesMeasuredUnderline
                        ? "font-bold text-text-primary"
                        : "font-semibold text-text-primary"
                      : "font-normal text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary"
                  )
                : isActive
                  ? usesMeasuredUnderline
                    ? "font-bold text-text-primary"
                    : isResponsiveStretch
                      ? "font-semibold text-text-primary max-lg:font-bold"
                      : "font-semibold text-text-primary"
                  : "font-medium text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary"
            )}
            data-tab-type={tab.type}
            key={tab.type}
            onClick={(event) => {
              handleTabClick(event, tab.type);
            }}
            onFocus={() => {
              onTabIntent?.(tab.type);
            }}
            onKeyDown={(event) => {
              handleTabKeyDown(event, tab.type);
            }}
            onMouseDown={handleTabPointerDown}
            onPointerDown={() => {
              onTabIntent?.(tab.type);
            }}
            onPointerEnter={() => {
              onTabIntent?.(tab.type);
            }}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: tab pattern requires role on li
            role="tab"
            style={usesEqualViewportShare ? equalViewportShareStyle : undefined}
            tabIndex={isActive ? 0 : -1}
            title={tab.name !== label ? tab.name : undefined}
          >
            {isActive && activeVariant === "pill" ? (
              <div className="absolute inset-0 rounded-control bg-brand-500/10 dark:bg-brand-500/20" />
            ) : null}
            <span
              className={cn(
                "relative z-tab flex items-center justify-center text-inherit",
                isScrollLayout ? "shrink-0" : "min-w-0",
                tab.suffix || tab.icon ? "gap-1" : "gap-0",
                (isStretchLayout || isResponsiveStretch) &&
                  "max-w-full gap-0.5 sm:gap-1 lg:gap-1.5"
              )}
              data-tab-label=""
            >
              {tab.icon ? (
                <span
                  aria-hidden
                  className={cn(
                    "shrink-0 [&>img]:size-4 [&>svg]:size-icon-sm",
                    denseScroll && "[&>img]:size-3.5 [&>svg]:size-icon-xs",
                    (isStretchLayout || isResponsiveStretch) &&
                      "[&>svg]:size-icon-xs lg:[&>svg]:size-icon-sm",
                    isActive ? "text-brand-500" : "text-text-secondary"
                  )}
                >
                  {tab.icon}
                </span>
              ) : null}
              <span
                className={cn(
                  "relative whitespace-nowrap",
                  isScrollLayout
                    ? "shrink-0"
                    : cn(
                        "min-w-0 truncate",
                        tab.compactLabel ? "max-w-[8.5rem]" : "max-w-full"
                      ),
                  (isStretchLayout || isResponsiveStretch) &&
                    !stableTabMetrics &&
                    !preferShortName &&
                    (isProminentSize
                      ? stretchLabelTextClass
                      : "text-sm leading-tight lg:text-sm")
                )}
              >
                {preferShortName ? (
                  label
                ) : isScrollLayout ? (
                  tab.shortName ? (
                    // A phone-width scroll bar otherwise cuts the last label
                    // mid-word (or mid-count) at the edge.
                    <>
                      <span className="sm:hidden">{tab.shortName}</span>
                      <span className="hidden sm:inline">{tab.name}</span>
                    </>
                  ) : (
                    tab.name
                  )
                ) : stableTabMetrics ? (
                  <>
                    <span
                      className={
                        compactShortNameUntilLg ? "lg:hidden" : "md:hidden"
                      }
                    >
                      {tab.shortName ?? tab.name}
                    </span>
                    <span
                      className={
                        compactShortNameUntilLg
                          ? "hidden lg:inline"
                          : "hidden md:inline"
                      }
                    >
                      {tab.name}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="lg:hidden">
                      {tab.shortName ?? tab.name}
                    </span>
                    <span className="hidden lg:inline">{tab.name}</span>
                  </>
                )}
              </span>
              {tab.suffix ? (
                <span className="inline-flex shrink-0 items-center self-center">
                  {tab.suffix}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );

  const scrollFadeClass = cn(
    "pointer-events-none absolute inset-y-0 z-local to-transparent transition-opacity duration-150 ease-standard",
    scrollFadeFromClass
  );

  const tabScrollShell = (
    <div
      className={cn(
        "relative min-w-0 flex-1 overflow-x-clip",
        isStretchLayout && "flex min-h-11 flex-col"
      )}
    >
      {hasScrollFades ? (
        <>
          <div
            aria-hidden
            className={cn(
              scrollFadeClass,
              "left-0 w-5 bg-gradient-to-r from-90%",
              scrollEdges.start ? "opacity-100" : "opacity-0"
            )}
          />
          <div
            aria-hidden
            className={cn(
              scrollFadeClass,
              "right-0 w-8 bg-gradient-to-l from-90%",
              scrollEdges.end ? "opacity-100" : "opacity-0"
            )}
          />
        </>
      ) : null}
      {tabList}
    </div>
  );

  if (trailingSlot) {
    return (
      <div className="flex w-full min-w-0 items-stretch">
        {tabScrollShell}
        <div
          className={cn(
            "shrink-0 items-center justify-center",
            trailingAlwaysVisible ? "flex min-h-11" : "hidden min-h-11 lg:flex"
          )}
        >
          {trailingSlot}
        </div>
      </div>
    );
  }

  if (showScrollFade && isScrollLayout) {
    return <div className="relative min-w-0 flex-1">{tabScrollShell}</div>;
  }

  return tabList;
};

export default memo(Tabs);
