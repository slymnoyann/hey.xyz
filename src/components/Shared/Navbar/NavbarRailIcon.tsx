import { forwardRef, memo, type ReactNode } from "react";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import cn from "@/helpers/cn";
import AnimatedIcon, { type AnimatedIconHandle } from "./AnimatedIcon";
import NavMotionGlyph from "./NavMotionGlyph";
import { NAV_ICON_BOX, navIconClassName } from "./navIconStyles";
import type { NavIcon } from "./navItems.config";
import {
  NAV_RAIL_ICON_BOX_CLASS,
  type NavRailIconKey
} from "./navRailIconOptics";

interface NavbarRailIconProps {
  accessory?: ReactNode;
  iconKey: NavRailIconKey;
  isActive: boolean;
  outline: NavIcon;
  solid: NavIcon;
}

const GLYPH_FRAME_CLASS = cn(
  "relative inline-flex items-center justify-center overflow-visible",
  NAV_RAIL_ICON_BOX_CLASS,
  "nav-expanded:size-7"
);

const NavbarRailIcon = forwardRef<AnimatedIconHandle, NavbarRailIconProps>(
  ({ accessory, iconKey, isActive, solid: SolidIcon }, ref) => {
    return (
      <span className={NAV_ICON_BOX}>
        {/*
          `data-nav-icon` keys the hover motion in motion.css; `data-nav-body`
          is the whole glyph, which hops / turns as one piece. The selected
          (filled) glyph stays on screen while hovered and moves too, instead
          of swapping to the outline — the swap read as the selection
          blinking off.
        */}
        <span
          className={GLYPH_FRAME_CLASS}
          data-nav-active={isActive ? "" : undefined}
          data-nav-icon={iconKey}
        >
          <AnimatedIcon name={iconKey} ref={ref}>
            <span className="inline-grid place-items-center" data-nav-body="">
              <IconSwap
                a={
                  <NavMotionGlyph
                    className={navIconClassName(false, iconKey)}
                    iconKey={iconKey}
                  />
                }
                b={
                  <span className="flex items-center justify-center leading-none">
                    <SolidIcon
                      aria-hidden
                      className={navIconClassName(true, iconKey)}
                    />
                  </span>
                }
                isB={isActive}
                withPop={false}
              />
            </span>
          </AnimatedIcon>
          {accessory}
        </span>
      </span>
    );
  }
);

NavbarRailIcon.displayName = "NavbarRailIcon";

export default memo(NavbarRailIcon);
