import { createTrackedStore } from "@/store/createTrackedStore";

interface ComposerRouteFeedState {
  routeComposerFeed: string | undefined;
  routeComposerGroup: string | undefined;
  setRouteComposerFeed: (feed?: string, group?: string) => void;
}

const { useStore: useComposerRouteFeedStore } =
  createTrackedStore<ComposerRouteFeedState>((set) => ({
    routeComposerFeed: undefined,
    routeComposerGroup: undefined,
    setRouteComposerFeed: (feed, group) =>
      set({
        routeComposerFeed: typeof feed === "string" ? feed : undefined,
        routeComposerGroup: typeof group === "string" ? group : undefined
      })
  }));

export { useComposerRouteFeedStore };
