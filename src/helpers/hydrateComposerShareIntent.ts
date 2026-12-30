import type { ApolloClient } from "@apollo/client";
import { LENS_NAMESPACE } from "@/data/constants";
import {
  buildShareIntentPostContent,
  getShareIntentVia
} from "@/helpers/buildShareIntentPostContent";
import resolveAccountByLocalName from "@/helpers/resolveAccountByLocalName";

interface ComposerEditorHandle {
  focusEnd: () => void;
  getMarkdown: () => string;
  insertMention: (attrs: {
    id: string;
    kind: "account";
    value: string;
  }) => void;
  insertText: (text: string) => void;
  setMarkdown: (markdown: string) => void;
}

interface HydrateComposerShareIntentOptions {
  client: ApolloClient<object>;
  editor: ComposerEditorHandle;
  searchParams: URLSearchParams;
  setPostContent: (content: string) => void;
}

const hydrateComposerShareIntent = async ({
  client,
  editor,
  searchParams,
  setPostContent
}: HydrateComposerShareIntentOptions): Promise<boolean> => {
  const text = searchParams.get("text");

  if (!text) {
    return false;
  }

  const body = buildShareIntentPostContent({
    text,
    url: searchParams.get("url"),
    via: null
  });

  if (!body) {
    return false;
  }

  editor.setMarkdown(body);

  const via = getShareIntentVia(searchParams);

  if (via) {
    const account = await resolveAccountByLocalName(client, via);

    editor.focusEnd();

    if (account) {
      editor.insertText("\n\nvia ");
      editor.insertMention({
        id: account.address,
        kind: "account",
        value: account.username
      });
    } else {
      editor.insertText(`\n\nvia @${LENS_NAMESPACE}${via}`);
    }
  }

  setPostContent(editor.getMarkdown());

  return true;
};

export default hydrateComposerShareIntent;
