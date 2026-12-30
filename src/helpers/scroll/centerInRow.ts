import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";

/**
 * Slides a sideways row until `item` sits in its middle, as far as it reaches.
 *
 * Not `scrollIntoView`: that also moves every box around the row, so a card
 * that merely clips its decoration slid sideways along with it, and a tab bar
 * stuck to the top scrolled the whole feed under it by 70px.
 */
export const centerInRow = (item: HTMLElement): void => {
  const row = item.parentElement;

  if (!row) {
    return;
  }

  const itemBox = item.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();

  row.scrollBy({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    left: itemBox.left + itemBox.width / 2 - (rowBox.left + rowBox.width / 2)
  });
};
