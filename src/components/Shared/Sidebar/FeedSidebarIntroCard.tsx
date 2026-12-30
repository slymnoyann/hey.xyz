import { lazy, memo, Suspense } from "react";
import type { SidebarIntroCardKey } from "@/helpers/sidebarIntroFeedCards";

const PremiumIntroCard = lazy(() => import("./PremiumIntroCard"));

interface FeedSidebarIntroCardRowProps {
  card: SidebarIntroCardKey;
}

// The row is already a feed band (inset + bottom rule), so the nested card
// frame is stripped: a bordered, rounded box in a flat, borderless feed read
// as a foreign widget instead of a row.
export const FeedSidebarIntroCardRow = memo(
  ({ card }: FeedSidebarIntroCardRowProps) =>
    card === "premium" ? (
      <div className="w-full min-w-0 border-border-default border-b px-5 py-4 [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent [&>div]:shadow-none">
        <Suspense fallback={null}>
          <PremiumIntroCard />
        </Suspense>
      </div>
    ) : null
);

FeedSidebarIntroCardRow.displayName = "FeedSidebarIntroCardRow";
