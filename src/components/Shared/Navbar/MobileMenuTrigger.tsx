import { Bars3Icon } from "@heroicons/react/24/outline";
import type { KeyboardEvent } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { useMobileDrawerModalStore } from "@/store/non-persisted/modal/useMobileDrawerModalStore";

interface MobileMenuTriggerProps {
  className?: string;
}

/**
 * Mobile top-bar drawer trigger.
 *
 * Draws a menu glyph rather than the signed-in avatar: this control opens the
 * navigation drawer (links, account, appearance), not the account menu, so an
 * avatar promised account settings and guests got a generic person icon for the
 * same action. The avatar still represents the account inside the drawer and in
 * the desktop rail.
 */
const MobileMenuTrigger = ({ className }: MobileMenuTriggerProps) => {
  const { t } = useLocale();
  const { setShow: setShowMobileDrawer } = useMobileDrawerModalStore();

  const handleOpenMenu = () => {
    hapticSelection();
    setShowMobileDrawer(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    handleOpenMenu();
  };

  return (
    <button
      aria-label={t("navbar.menu")}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-text-primary transition-colors md:hidden",
        "hover:bg-surface-hover focus-visible:bg-surface-hover",
        className
      )}
      onClick={handleOpenMenu}
      onKeyDown={handleKeyDown}
      type="button"
    >
      <Bars3Icon aria-hidden className="size-icon-lg" />
    </button>
  );
};

export default MobileMenuTrigger;
