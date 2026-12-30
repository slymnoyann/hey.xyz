export const OPEN_POST_MENU_EVENT = "hey:open-post-menu";

export const dispatchOpenPostMenu = (postId: string): void => {
  window.dispatchEvent(
    new CustomEvent(OPEN_POST_MENU_EVENT, { detail: { postId } })
  );
};
