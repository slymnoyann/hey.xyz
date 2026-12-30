import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import { memo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import cn from "@/helpers/cn";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import { hasHomeKeepAliveOrigin } from "@/helpers/navigation/homeKeepAlivePaths";
import {
  navigateBackWithHistoryFallback,
  shouldHomeRestoreFeedFromDetailOverlay
} from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import { useLocale } from "@/hooks/useLocale";

interface BackButtonProps {
  /** Hide on phone, where this screen is already a bottom-nav root. */
  hideOnCompact?: boolean;
  /** Hide on tablet/desktop where the sidebar already marks this destination. */
  hideOnWide?: boolean;
  path?: string;
  /** Takes over going back, for a page that knows better where from. */
  onBack?: () => void;
}

const BackButton = ({
  hideOnCompact = false,
  hideOnWide = false,
  onBack,
  path
}: BackButtonProps) => {
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const overlayPort = resolveDetailOverlayPortContent(location.pathname);
  const isHomeOverlay =
    hasHomeKeepAliveOrigin() && overlayPort != null && (!path || path === "/");

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }

    if (
      path &&
      !(
        path === "/" &&
        shouldHomeRestoreFeedFromDetailOverlay(location.pathname, "/")
      )
    ) {
      safeStartViewTransition(() => navigate(path));
      return;
    }

    navigateBackWithHistoryFallback(navigate, "/", location.pathname);
  }, [location.pathname, navigate, onBack, path]);

  const backLabel = isHomeOverlay
    ? `${t("common.goBack")}, ${t("navbar.home")}`
    : path === "/"
      ? `${t("common.goBack")}, ${t("navbar.home")}`
      : t("common.goBack");

  return (
    <button
      aria-label={backLabel}
      className={cn(
        // Pulls the box so the 24px glyph (centred in the 44px target) lands on
        // the row's content edge instead of 10px inside it. On a phone the
        // arrow stands over the posts' photos and the title over their text.
        "-ml-2 inline-flex size-11 items-center justify-center rounded-full outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover sm:-ml-2.5",
        hideOnCompact && "hidden md:inline-flex",
        hideOnWide && "md:hidden"
      )}
      data-post-overlay-back
      onClick={handleBack}
      type="button"
    >
      <ChevronLeftIcon aria-hidden className="size-icon-xl text-text-primary" />
    </button>
  );
};

export default memo(BackButton);
