import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";
import type { AccountLike } from "@/types/lensFragments";

interface State {
  accountShellByKey: Record<string, AccountLike>;
  clearAccountShell: (key: string) => void;
  clearPostShell: (slug: string) => void;
  getAccountShell: (key: string) => AccountLike | null;
  getPostShell: (slug: string) => AnyPostFragment | null;
  postShellBySlug: Record<string, AnyPostFragment>;
  setAccountShell: (account: AccountLike) => void;
  setPostShell: (post: AnyPostFragment) => void;
}

const { store: navigationShellStore, useStore: useNavigationShellStore } =
  createTrackedStore<State>((set, get) => ({
    accountShellByKey: {},
    clearAccountShell: (key) =>
      set((state) => {
        if (!state.accountShellByKey[key]) {
          return state;
        }

        const next = { ...state.accountShellByKey };
        delete next[key];
        return { accountShellByKey: next };
      }),
    clearPostShell: (slug) =>
      set((state) => {
        if (!state.postShellBySlug[slug]) {
          return state;
        }

        const next = { ...state.postShellBySlug };
        delete next[slug];
        return { postShellBySlug: next };
      }),
    getAccountShell: (key) => get().accountShellByKey[key] ?? null,
    getPostShell: (slug) => get().postShellBySlug[slug] ?? null,
    postShellBySlug: {},
    setAccountShell: (account) =>
      set((state) => {
        const next = { ...state.accountShellByKey };
        if (account.address) {
          next[account.address.toLowerCase()] = account;
        }
        const localName = account.username?.localName;
        if (localName) {
          next[localName.toLowerCase()] = account;
        }
        return { accountShellByKey: next };
      }),
    setPostShell: (post) =>
      set((state) => {
        const next = { ...state.postShellBySlug };
        if (post.slug) {
          next[post.slug] = post;
        }
        if (isRepost(post) && post.repostOf?.slug) {
          next[post.repostOf.slug] = post;
        }
        return { postShellBySlug: next };
      })
  }));

export { navigationShellStore, useNavigationShellStore };

export const setPostShell = (post: AnyPostFragment): void => {
  navigationShellStore.getState().setPostShell(post);
};

export const getPostShell = (slug: string): AnyPostFragment | null => {
  if (!slug) {
    return null;
  }

  return navigationShellStore.getState().getPostShell(slug);
};

export const clearPostShell = (slug: string): void => {
  if (!slug) {
    return;
  }

  navigationShellStore.getState().clearPostShell(slug);
};

export const setAccountShell = (account: AccountLike): void => {
  navigationShellStore.getState().setAccountShell(account);
};

export const getAccountShell = (key: string): AccountLike | null => {
  if (!key) {
    return null;
  }

  return navigationShellStore.getState().getAccountShell(key.toLowerCase());
};

export const clearAccountShell = (key: string): void => {
  if (!key) {
    return;
  }

  navigationShellStore.getState().clearAccountShell(key.toLowerCase());
};
