import { MoonIcon, SunIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { lazy, memo, Suspense } from "react";
import { useLocation, useSearchParams } from "react-router";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const MobileDailyHpChip = lazy(() => import("./MobileDailyHpChip"));

/** The glyph, not its target, ends on the 16px edge of the posts below. */
const topBarActionClassName =
  "-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-text-primary transition-colors outline-hidden hover:bg-surface-hover focus-visible:bg-surface-hover";

const MobileTopBarRightSlot = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentAccount } = useAccountStore();
  const { theme, toggleTheme } = useTheme();

  if (pathname.startsWith("/search")) {
    const query = searchParams.get("q");

    if (!query) {
      return <div aria-hidden className="size-8" />;
    }

    const handleClearSearch = () => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("q");
      setSearchParams(nextParams);
    };

    return (
      <button
        aria-label={t("search.clearQuery")}
        className={cn(topBarActionClassName, "justify-self-end")}
        onClick={handleClearSearch}
        type="button"
      >
        <XMarkIcon aria-hidden className="size-icon-lg" />
      </button>
    );
  }

  if (!currentAccount && pathname === "/") {
    const isLight = theme === "light";

    return (
      <button
        aria-label={isLight ? t("navbar.darkMode") : t("navbar.lightMode")}
        className={cn(topBarActionClassName, "justify-self-end")}
        onClick={() => {
          umami.track("switch_theme", {
            theme: isLight ? "dark" : "light"
          });
          toggleTheme();
        }}
        type="button"
      >
        <IconSwap
          a={<MoonIcon aria-hidden className="size-icon-lg" />}
          b={<SunIcon aria-hidden className="size-icon-lg" />}
          isB={!isLight}
          withPop={false}
        />
      </button>
    );
  }

  if (currentAccount && pathname === "/") {
    return (
      <Suspense fallback={<div aria-hidden className="size-8" />}>
        <MobileDailyHpChip />
      </Suspense>
    );
  }

  return <div aria-hidden className="size-8" />;
};

export default memo(MobileTopBarRightSlot);
