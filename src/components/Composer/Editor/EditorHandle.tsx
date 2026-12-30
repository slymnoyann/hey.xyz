import type { Editor } from "prosekit/core";
import { TextSelection } from "prosekit/pm/state";
import type { FC, ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from "react";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import {
  getMarkdownContent,
  setMarkdownContent
} from "@/helpers/prosekit/markdownContent";

interface EditorHandle {
  focusEnd: () => void;
  getMarkdown: () => string;
  insertCustomEmoji: (attrs: {
    alias: string;
    alt?: string;
    src: string;
  }) => void;
  insertMention: (attrs: {
    id: string;
    kind: "account";
    value: string;
  }) => void;
  insertText: (text: string) => void;
  setMarkdown: (markdown: string) => void;
}

const HandleContext = createContext<EditorHandle | null>(null);
const SetHandleContext = createContext<
  ((handle: EditorHandle | null) => void) | null
>(null);

interface EditorProps {
  children: ReactNode;
}

const Provider = ({ children }: EditorProps) => {
  const [editorHandle, setEditorHandle] = useState<EditorHandle | null>(null);

  const registerHandle = useCallback((handle: EditorHandle | null) => {
    setEditorHandle(handle);
  }, []);

  return (
    <HandleContext.Provider value={editorHandle}>
      <SetHandleContext.Provider value={registerHandle}>
        {children}
      </SetHandleContext.Provider>
    </HandleContext.Provider>
  );
};

export const useEditorContext = (): EditorHandle | null => {
  return useContext(HandleContext);
};

export const useEditorHandle = (editor: Editor<EditorExtension>) => {
  const registerHandle = useContext(SetHandleContext);

  useEffect(() => {
    const handle: EditorHandle = {
      focusEnd: (): void => {
        if (!editor.mounted) {
          return;
        }

        const { dispatch, state } = editor.view;
        const transaction = state.tr.setSelection(
          TextSelection.atEnd(state.doc)
        );
        dispatch(transaction);
        editor.view.dom.focus({ preventScroll: true });
      },
      getMarkdown: (): string => {
        return getMarkdownContent(editor);
      },
      insertCustomEmoji: (attrs): void => {
        if (!editor.mounted) {
          return;
        }

        const inserted = editor.commands.insertCustomEmoji({
          alias: attrs.alias,
          alt: attrs.alt ?? attrs.alias,
          src: attrs.src
        });

        if (!inserted) {
          editor.commands.insertText({ text: `:${attrs.alias}:` });
        }

        editor.view.dom.focus({ preventScroll: true });
      },
      insertMention: (attrs): void => {
        if (!editor.mounted) {
          return;
        }

        editor.commands.insertMention(attrs);
      },
      insertText: (text: string): void => {
        if (!editor.mounted) {
          return;
        }

        editor.commands.insertText({ text });
      },
      setMarkdown: (markdown: string): void => {
        setMarkdownContent(editor, markdown);
      }
    };

    registerHandle?.(handle);

    return () => {
      registerHandle?.(null);
    };
  }, [editor, registerHandle]);
};

export const withEditorContext = <Props extends object>(
  Component: FC<Props>
): FC<Props> => {
  const WithEditorContext: FC<Props> = (props: Props) => {
    return (
      <Provider>
        <Component {...props} />
      </Provider>
    );
  };

  return WithEditorContext;
};
