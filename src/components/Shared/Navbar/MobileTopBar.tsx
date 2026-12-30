import type { ReactNode } from "react";
import { Link } from "react-router";
import MobileMenuTrigger from "@/components/Shared/Navbar/MobileMenuTrigger";
import MobileTopBarRightSlot from "@/components/Shared/Navbar/MobileTopBarRightSlot";
import Image from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface MobileTopBarProps {
  className?: string;
  logoTo?: string;
  /** When a sticky guest auth strip already owns the notch inset. */
  omitTopSafeArea?: boolean;
  rightSlot?: ReactNode;
}

const MobileTopBar = ({
  className,
  logoTo = "/",
  omitTopSafeArea = false,
  rightSlot
}: MobileTopBarProps) => {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        "md:hidden",
        omitTopSafeArea ? undefined : "pt-[env(safe-area-inset-top,0px)]",
        className
      )}
    >
      <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center px-3">
        {/* The glyph stands on the 16px edge of the posts below; its 44px
            target reaches past it to the edge of the screen. */}
        <MobileMenuTrigger className="-ml-[11px] justify-self-start" />
        <Link
          aria-label={t("common.brandLogoAlt")}
          className="flex size-11 items-center justify-center justify-self-center rounded-full transition-opacity hover:opacity-80"
          to={logoTo}
        >
          <Image
            alt={t("common.brandLogoAlt")}
            className="size-6"
            height={24}
            priority
            src="/logo-nav.png"
            width={24}
          />
        </Link>
        <div className="flex justify-self-end">
          {rightSlot ?? <MobileTopBarRightSlot />}
        </div>
      </div>
    </div>
  );
};

export default MobileTopBar;
