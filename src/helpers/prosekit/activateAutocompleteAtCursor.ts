import type { EditorView } from "prosekit/pm/view";

/** Start ProseKit autocomplete after paste/programmatic inserts (it only auto-starts on typed text). */
export const activateAutocompleteAtCursor = (view: EditorView): boolean => {
  const { empty, from } = view.state.selection;

  if (!empty) {
    return false;
  }

  let handled = false;

  view.someProp("handleTextInput", (handler) => {
    const result = handler(view, from, from, "", () => view.state.tr);

    if (result) {
      handled = true;
    }

    return result;
  });

  return handled;
};
