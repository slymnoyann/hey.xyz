import type { Editor } from "prosekit/core";
import { useEffect } from "react";
import { isDesktopViewport } from "@/helpers/isDesktopViewport";
import type { EditorExtension } from "@/helpers/prosekit/extension";

const useFocus = (
  editor: Editor<EditorExtension>,
  shouldAutoFocus: boolean
) => {
  useEffect(() => {
    if (!shouldAutoFocus || !isDesktopViewport()) {
      return;
    }

    if (!editor.mounted) {
      return;
    }

    editor.view.dom.focus({ preventScroll: true });
  }, [editor, shouldAutoFocus]);
};

export default useFocus;
