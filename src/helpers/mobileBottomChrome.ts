import cn from "@/helpers/cn";
import { SURFACE_GLASS_CHROME_CLASS } from "@/helpers/surfaceLayers";

/** Shared surface of the mobile bottom nav + guest auth bar (opaque on phones). */
export const MOBILE_BOTTOM_CHROME_CLASS = cn(
  "border-border-default",
  SURFACE_GLASS_CHROME_CLASS
);
