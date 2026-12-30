import { useApolloClient } from "@apollo/client";
import {
  defineDOMEventHandler,
  defineDropHandler,
  definePasteHandler,
  type Editor,
  nodeFromHTML,
  union
} from "prosekit/core";
import type { EditorView } from "prosekit/pm/view";
import { useExtension } from "prosekit/react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import { MAX_IMAGE_UPLOAD } from "@/data/constants";
import { collectComposerThreadMentionContext } from "@/helpers/collectComposerThreadAccounts";
import { textMayContainAccountMention } from "@/helpers/extractPastedAccountMentionHandles";
import getAccount from "@/helpers/getAccount";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { hydratePastedAccountMentions } from "@/helpers/prosekit/hydratePastedAccountMentions";
import {
  pastedPlainTextToMarkdown,
  shouldPreservePlainTextParagraphs
} from "@/helpers/prosekit/insertPastedPlainText";
import { htmlFromComposerMarkdown } from "@/helpers/prosekit/markdown";
import { getRecentMentionAccounts } from "@/helpers/recentMentionAccounts";
import { validateAttachmentFiles } from "@/helpers/validateAttachmentFiles";
import { useLocale } from "@/hooks/useLocale";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import { formatTranslation } from "@/i18n/formatTranslation";
import { PageSize, useFollowingQuery } from "@/indexer/generated";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const handleFiles = (
  event: Event,
  files: FileList | null | undefined,
  onPaste: (files: FileList) => void
): boolean => {
  if (files?.length) {
    event.preventDefault();
    onPaste(files);
    return true;
  }

  return false;
};

const definePasteDropExtension = (
  onPasteFiles: (files: FileList) => void,
  onPastedText: (view: EditorView) => void
) => {
  const scheduleMentionHydration = (view: EditorView) => {
    queueMicrotask(() => onPastedText(view));
  };

  const pasteTextExtension = definePasteHandler((view, event) => {
    if (event.clipboardData?.files?.length) {
      return false;
    }

    const plainText = event.clipboardData?.getData("text/plain") ?? "";

    if (shouldPreservePlainTextParagraphs(plainText)) {
      event.preventDefault();

      const markdown = pastedPlainTextToMarkdown(plainText);

      if (markdown) {
        const html = htmlFromComposerMarkdown(markdown);
        const doc = nodeFromHTML(html, { schema: view.state.schema });
        const slice = doc.slice(0, doc.content.size);

        view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView());
      }

      scheduleMentionHydration(view);
      return true;
    }

    if (textMayContainAccountMention(plainText)) {
      scheduleMentionHydration(view);
    }

    return false;
  });

  const dropExtension = defineDropHandler((_view, event): boolean =>
    handleFiles(event, event?.dataTransfer?.files, onPasteFiles)
  );

  const pasteFilesExtension = defineDOMEventHandler(
    "paste",
    (_view, event): boolean => {
      const { clipboardData } = event;
      const files = clipboardData?.files;

      if (!files?.length) {
        return false;
      }

      const plainText = clipboardData?.getData("text/plain").trim() ?? "";

      // A copied image often carries its own address or file name as text.
      // Real text (Word, Excel) still wins over the picture made from it.
      const isFileLabel =
        /^(https?|file|data):\S+$/i.test(plainText) ||
        Array.from(files).some(({ name }) => name === plainText);

      if (plainText && !isFileLabel) {
        return false;
      }

      return handleFiles(event, files, onPasteFiles);
    }
  );

  return union([pasteTextExtension, dropExtension, pasteFilesExtension]);
};

export const usePaste = (editor: Editor<EditorExtension>) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const { currentAccount } = useAccountStore();
  const { state } = useComposerContext();
  const { attachments, setMediaError } = usePostAttachmentStore();
  const { handleUploadAttachments } = useUploadAttachments();
  const { data: followingData } = useFollowingQuery({
    fetchPolicy: "cache-first",
    skip: !currentAccount?.address,
    variables: {
      request: {
        account: currentAccount?.address ?? "",
        pageSize: PageSize.Fifty
      }
    }
  });
  const localAccountsRef = useRef<Array<{ address: string; username: string }>>(
    []
  );

  localAccountsRef.current = [
    ...collectComposerThreadMentionContext({
      commentOn: state.commentOn,
      quotedPost: state.quotedPost,
      viewerAddress: currentAccount?.address
    }).suggestions,
    ...getRecentMentionAccounts(),
    ...(followingData?.following?.items ?? []).flatMap((item) => {
      const account = item.following;

      if (!account?.address) {
        return [];
      }

      return [
        {
          address: account.address,
          username: getAccount(account).username
        }
      ];
    })
  ];

  const handlePasteFiles = useCallback(
    async (pastedFiles: FileList) => {
      const error = validateAttachmentFiles(pastedFiles, attachments);

      if (error === "type") {
        toast.error(t("shared.post.fileFormatNotAllowed"));
        return;
      }

      if (error === "count") {
        setMediaError(
          formatTranslation(
            t("home.composer.validation.pasteAttachmentLimit"),
            {
              maxImages: MAX_IMAGE_UPLOAD
            }
          )
        );
        return;
      }

      try {
        await handleUploadAttachments(pastedFiles);
      } catch {
        toast.error(t("shared.post.uploadFailed"));
      }
    },
    [attachments, handleUploadAttachments, setMediaError, t]
  );

  const handlePasteFilesRef = useRef(handlePasteFiles);
  const handlePastedTextRef = useRef<(view: EditorView) => void>(
    () => undefined
  );

  useEffect(() => {
    handlePasteFilesRef.current = handlePasteFiles;
  }, [handlePasteFiles]);

  useEffect(() => {
    handlePastedTextRef.current = (view) => {
      void hydratePastedAccountMentions({
        client,
        localAccounts: localAccountsRef.current,
        view
      });
    };
  }, [client]);

  const extension = useMemo(() => {
    return definePasteDropExtension(
      (files) => handlePasteFilesRef.current(files),
      (view) => handlePastedTextRef.current(view)
    );
  }, []);

  useExtension(extension, { editor });
};
