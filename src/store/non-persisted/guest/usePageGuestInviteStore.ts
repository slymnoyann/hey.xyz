import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  claimDockedAction: () => void;
  claimInvite: () => void;
  claimedBy: number;
  dockedActionBy: number;
  releaseDockedAction: () => void;
  releaseInvite: () => void;
}

/**
 * How many mounted surfaces already own this screen's guest invitation.
 *
 * A page wall or the Premium plan cards are the strongest invitation a guest
 * page can make, and they sit in the middle of the column. The rail card and
 * the bottom bar read this count and step back, so one screen never asks a
 * visitor to join three times in three different places. Pages register
 * themselves instead of the chrome guessing from a route list, so a new gated
 * page is covered the moment it renders its own card.
 */
const { store: pageGuestInviteStore, useStore: usePageGuestInviteStore } =
  createTrackedStore<State>((set) => ({
    claimDockedAction: () =>
      set((state) => ({ dockedActionBy: state.dockedActionBy + 1 })),
    claimedBy: 0,
    claimInvite: () => set((state) => ({ claimedBy: state.claimedBy + 1 })),
    dockedActionBy: 0,
    releaseDockedAction: () =>
      set((state) => ({
        dockedActionBy: Math.max(0, state.dockedActionBy - 1)
      })),
    releaseInvite: () =>
      set((state) => ({ claimedBy: Math.max(0, state.claimedBy - 1) }))
  }));

export const usePageOwnsGuestInvite = (): boolean =>
  usePageGuestInviteStore().claimedBy > 0;

/**
 * A page that docks its primary action above the phone bottom nav (the bridge
 * button) owns that strip: the guest bar sits at the same offset and covered
 * the button. Unlike `claimInvite` this leaves the wide-screen rail card alone.
 */
export const usePageDocksBottomAction = (): boolean =>
  usePageGuestInviteStore().dockedActionBy > 0;

export { pageGuestInviteStore };
