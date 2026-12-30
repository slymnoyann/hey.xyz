import { NAV_ASIDE } from "@/components/Shared/Navbar/navIconStyles";
import Card from "@/components/Shared/UI/Card";
import cn from "@/helpers/cn";
import {
  SURFACE_CANVAS_CLASS,
  SURFACE_CHROME_CLASS,
  SURFACE_STICKY_AFTER_CLASS,
  SURFACE_STICKY_CLASS
} from "@/helpers/surfaceLayers";

const SurfaceLayersPreview = () => {
  return (
    <div
      className={cn("min-h-dvh p-4", SURFACE_CANVAS_CLASS)}
      data-surface-preview
    >
      <div className="mx-auto flex max-w-4xl gap-4">
        <aside
          aria-label="Navigation rail preview"
          className={cn(NAV_ASIDE, "relative h-40 shrink-0 rounded-control")}
        />
        <div className="min-w-0 flex-1 space-y-4">
          <Card variant="panel">
            <div
              className={cn(
                "sticky top-0 isolate border-border-default border-b px-5 py-3 font-semibold text-sm",
                SURFACE_STICKY_CLASS,
                "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:z-local after:h-px",
                SURFACE_STICKY_AFTER_CLASS
              )}
              data-sticky-feed-bar
            >
              Sticky feed header band
            </div>
            <div className="px-5 py-8 text-sm text-text-secondary">
              Raised card body on canvas
            </div>
          </Card>
          <nav
            aria-label="Bottom navigation preview"
            className={cn("rounded-control border-t p-3", SURFACE_CHROME_CLASS)}
          >
            <div className="grid grid-cols-5 gap-2 text-center text-text-secondary text-xs">
              <span>Home</span>
              <span>Search</span>
              <span>Wallet</span>
              <span>Notifications</span>
              <span>Settings</span>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default SurfaceLayersPreview;
