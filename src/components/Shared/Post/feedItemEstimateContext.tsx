import { createContext, useContext } from "react";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";

/**
 * Provides the active viewport tier to top-level feed posts so they can reserve
 * a realistic `min-height` estimate. `null` means estimation is disabled (e.g.
 * outside a virtualized feed), which is the default for nested posts.
 */
const FeedItemEstimateContext = createContext<FeedViewportTier | null>(null);

export const FeedItemEstimateProvider = FeedItemEstimateContext.Provider;

export const useFeedItemEstimateTier = (): FeedViewportTier | null =>
  useContext(FeedItemEstimateContext);
