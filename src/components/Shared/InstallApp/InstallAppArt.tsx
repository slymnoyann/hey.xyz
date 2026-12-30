import {
  ArrowUpOnSquareIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisVerticalIcon,
  LockClosedIcon,
  PlusIcon,
  Square2StackIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import cn from "@/helpers/cn";

/** The bottom of a phone, running off the top edge of the sheet. */
const Phone = ({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    aria-hidden
    className={cn(
      "flex h-52 w-full flex-col justify-end rounded-b-[2.25rem] border-2 border-t-0 px-4 pb-4",
      className
    )}
  >
    {children}
  </div>
);

const TILE_CLASS = "aspect-square min-w-0 flex-1 rounded-control";

/** A dock with room for one more app: Hey drops into the free place. */
export const InstallAppDockArt = () => (
  <Phone className="border-brand-400/60 bg-linear-to-b from-brand-950 via-brand-700 to-brand-500 bg-origin-border">
    <div className="flex gap-3 rounded-panel bg-white/20 p-3">
      <span className={cn(TILE_CLASS, "bg-white/40")} />
      <span className={cn(TILE_CLASS, "bg-white/40")} />
      <span className={cn(TILE_CLASS, "bg-white/40")} />
      <span
        className={cn(
          TILE_CLASS,
          "flex items-center justify-center bg-white shadow-elevated",
          "prompt-drop"
        )}
      >
        <img
          alt=""
          className="w-3/4"
          height={72}
          src="/logo-app-192.png"
          width={72}
        />
      </span>
    </div>
  </Phone>
);

/** What to look for in the browser: the button, then the menu row. */
export const InstallAppBrowserArt = ({
  label,
  method
}: {
  label: string;
  method: "menu" | "share";
}) => {
  const ToolIcon =
    method === "share" ? ArrowUpOnSquareIcon : EllipsisVerticalIcon;

  return (
    <Phone className="border-border-default bg-surface-canvas text-text-secondary">
      <div
        className={cn(
          "mb-3 flex items-center justify-between gap-2 rounded-control bg-surface-raised px-4 py-2.5 font-semibold text-sm text-text-primary shadow-elevated",
          "starting:translate-y-3 starting:opacity-0 transition-[opacity,translate] delay-200 duration-300 motion-reduce:transition-none"
        )}
      >
        <span className="truncate">{label}</span>
        <span className="flex size-5 shrink-0 items-center justify-center rounded-control border-2 border-current">
          <PlusIcon className="size-icon-2xs" strokeWidth={3} />
        </span>
      </div>
      <div className="mb-3 flex items-center justify-center gap-1.5 rounded-control bg-surface-raised py-2 text-sm">
        <LockClosedIcon className="size-icon-xs" />
        hey.xyz
      </div>
      <div className="flex items-center justify-between px-1">
        <ChevronLeftIcon className="size-icon-lg" />
        <ChevronRightIcon className="size-icon-lg opacity-50" />
        <span className="relative flex size-9 items-center justify-center rounded-full bg-brand-600/15 text-brand-500">
          <ToolIcon className="size-icon-lg" />
        </span>
        <BookOpenIcon className="size-icon-lg" />
        <Square2StackIcon className="size-icon-lg" />
      </div>
    </Phone>
  );
};
