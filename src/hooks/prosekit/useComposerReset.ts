import type { Editor } from "prosekit/core";
import { useEffect, useRef } from "react";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { setMarkdownContent } from "@/helpers/prosekit/markdownContent";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";

const useComposerReset = (
  editor: Editor<EditorExtension>,
  composerKey: string
) => {
  const { composerResetSignal, composerResetSignalsByKey } = usePostStore();
  const resetSignal =
    composerResetSignal + (composerResetSignalsByKey[composerKey] ?? 0);
  const lastResetSignalRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal === lastResetSignalRef.current) {
      return;
    }

    lastResetSignalRef.current = resetSignal;
    setMarkdownContent(editor, "");
  }, [editor, resetSignal]);
};

export default useComposerReset;
