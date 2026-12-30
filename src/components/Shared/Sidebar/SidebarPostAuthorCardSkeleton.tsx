import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import { TextBar } from "@/components/Shared/Shimmer/TextBars";
import cn from "@/helpers/cn";
import { SIDEBAR_CARD_TITLE_CLASS } from "@/helpers/designSystem";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";

/** Most authors' bios take about three lines of this card. */
export const PostAuthorBioBars = () => (
  <div aria-hidden className="mt-2 text-sm leading-snug">
    <TextBar barClassName="w-full" />
    <TextBar barClassName="w-11/12" />
    <TextBar barClassName="w-2/3" />
  </div>
);

/**
 * `SidebarPostAuthorCard` while the post itself is loading. The card used to
 * come in on top of the rail with the post and pushed all of it down.
 */
const SidebarPostAuthorCardSkeleton = () => (
  <div
    aria-hidden
    className={cn(SURFACE_CARD_CLASS, "overflow-hidden px-4 py-3")}
  >
    <TextBar
      barClassName="w-14"
      className={cn(SIDEBAR_CARD_TITLE_CLASS, "pb-2")}
    />
    <SingleAccountShimmer compactAvatar showFollowUnfollowButton />
    <PostAuthorBioBars />
  </div>
);

export default SidebarPostAuthorCardSkeleton;
