export const scrollMainColumnToTop = (
  scrollElement: HTMLElement | null,
  behavior: ScrollBehavior = "smooth"
): void => {
  if (scrollElement) {
    scrollElement.scrollTo({ behavior, top: 0 });
    return;
  }

  window.scrollTo({ behavior, top: 0 });
};
