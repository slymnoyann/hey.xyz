import { createContext, useContext } from "react";

/**
 * Provides the group address when rendering inside a dedicated `/g/:group`
 * page so feed rows can suppress redundant "Posted in …" badges without
 * subscribing every mounted `SinglePost` to `useLocation()`.
 */
export const GroupPageAddressContext = createContext<string | null>(null);

export const useGroupPageAddress = (): string | null =>
  useContext(GroupPageAddressContext);
