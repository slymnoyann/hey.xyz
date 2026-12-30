import type { Editor } from "prosekit/core";

export const deleteComposerAutocompleteMatch = (
  editor: Editor | null | undefined
): boolean => {
  if (!editor?.mounted) {
    return false;
  }

  const view = editor.view;
  const matchElement = view.dom.querySelector(".prosekit-autocomplete-match");

  if (!matchElement) {
    return false;
  }

  const from = view.posAtDOM(matchElement, 0);
  const to = view.posAtDOM(matchElement, matchElement.childNodes.length);

  if (from >= to) {
    return false;
  }

  view.dispatch(view.state.tr.delete(from, to));
  return true;
};
