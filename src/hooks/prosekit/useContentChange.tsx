import type { Editor } from "prosekit/core";
import { useDocChange } from "prosekit/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { getMarkdownContent } from "@/helpers/prosekit/markdownContent";
import useDebouncedCallback from "@/hooks/prosekit/useDebouncedCallback";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";

const DEBOUNCE_CHARS_THRESHOLD = 3000;
const DEBOUNCE_DELAY = 500;

const useContentChange = (
  editor: Editor<EditorExtension>,
  composerKey: string
) => {
  const { composerResetSignal, composerResetSignalsByKey, setPostContent } =
    usePostStore();
  const resetSignal =
    composerResetSignal + (composerResetSignalsByKey[composerKey] ?? 0);
  const [largeDocument, setLargeDocument] = useState(false);
  const resetSignalRef = useRef(resetSignal);
  const scheduledResetSignalRef = useRef(resetSignal);

  useEffect(() => {
    resetSignalRef.current = resetSignal;
  }, [resetSignal]);

  const updatePostContent = useCallback(
    (markdown: string) => {
      setLargeDocument(markdown.length > DEBOUNCE_CHARS_THRESHOLD);
      setPostContent(markdown, composerKey);
    },
    [composerKey, setPostContent]
  );

  const serializeContent = useCallback(() => {
    if (scheduledResetSignalRef.current !== resetSignalRef.current) {
      return;
    }

    const markdown = getMarkdownContent(editor);
    updatePostContent(markdown);
  }, [editor, updatePostContent]);

  const delay = largeDocument ? DEBOUNCE_DELAY : 0;
  const debouncedSetContent = useDebouncedCallback(serializeContent, delay);

  const scheduleSerializeContent = useCallback(() => {
    scheduledResetSignalRef.current = resetSignalRef.current;
    debouncedSetContent();
  }, [debouncedSetContent]);

  useDocChange(scheduleSerializeContent, { editor });
};

export default useContentChange;
