import { createContext, type ReactNode, useContext, useState } from "react";

const PostTranslateSlotContext = createContext<HTMLElement | null>(null);
const PostTranslateSlotRefContext = createContext<
  ((element: HTMLElement | null) => void) | null
>(null);

/**
 * Where the post renders its translation control: the context row above the
 * author (post pages, where a labelled line reads well) or the header beside
 * the `...` menu (feeds, where a label above every translated row crowded the
 * list, so it shrinks to one icon button).
 */
export type PostTranslateSlotPlacement = "context" | "header";

const PostTranslateSlotPlacementContext =
  createContext<PostTranslateSlotPlacement>("context");

/**
 * One per post: the body renders its translation control into the context row
 * above the author, after the community and the repost line.
 */
export const PostTranslateSlotProvider = ({
  children,
  placement = "context"
}: {
  children: ReactNode;
  placement?: PostTranslateSlotPlacement;
}) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  return (
    <PostTranslateSlotPlacementContext.Provider value={placement}>
      <PostTranslateSlotRefContext.Provider value={setSlot}>
        <PostTranslateSlotContext.Provider value={slot}>
          {children}
        </PostTranslateSlotContext.Provider>
      </PostTranslateSlotRefContext.Provider>
    </PostTranslateSlotPlacementContext.Provider>
  );
};

export const usePostTranslateSlotPlacement = () =>
  useContext(PostTranslateSlotPlacementContext);

export const usePostTranslateSlot = () => useContext(PostTranslateSlotContext);

/** Non-null when the surrounding post has a row for the control. */
export const usePostTranslateSlotRef = () =>
  useContext(PostTranslateSlotRefContext);
