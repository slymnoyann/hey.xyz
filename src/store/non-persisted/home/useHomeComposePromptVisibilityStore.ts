import { createTrackedStore } from "@/store/createTrackedStore";

/**
 * The home feed owns an inline compose row at the top of the column. While that
 * row is on screen it already is the "create post" affordance, so the mobile
 * floating action button stays out of the way and reappears once the row has
 * scrolled out of the column.
 */
interface HomeComposePromptVisibilityState {
  isHomeComposePromptVisible: boolean;
  setHomeComposePromptVisible: (visible: boolean) => void;
}

const {
  store: homeComposePromptVisibilityStore,
  useStore: useHomeComposePromptVisibilityStore
} = createTrackedStore<HomeComposePromptVisibilityState>((set) => ({
  isHomeComposePromptVisible: true,
  setHomeComposePromptVisible: (visible) =>
    set((prev) =>
      prev.isHomeComposePromptVisible === visible
        ? prev
        : { isHomeComposePromptVisible: visible }
    )
}));

const setHomeComposePromptVisible = (visible: boolean): void => {
  homeComposePromptVisibilityStore
    .getState()
    .setHomeComposePromptVisible(visible);
};

export {
  homeComposePromptVisibilityStore,
  setHomeComposePromptVisible,
  useHomeComposePromptVisibilityStore
};
