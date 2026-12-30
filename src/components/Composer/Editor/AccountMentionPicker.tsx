import { useEditor } from "prosekit/react";
import { AutocompletePopover } from "prosekit/react/autocomplete";
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import MentionSuggestionList from "@/components/Composer/Editor/MentionSuggestionList";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import { EditorRegex } from "@/data/regex";
import cn from "@/helpers/cn";
import { collectComposerThreadMentionContext } from "@/helpers/collectComposerThreadAccounts";
import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { deleteComposerAutocompleteMatch } from "@/helpers/prosekit/deleteComposerAutocompleteMatch";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";
import {
  addRecentMentionAccount,
  storedMentionFromSelection
} from "@/helpers/recentMentionAccounts";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useMediaQuery } from "@/hooks/browserHooks";
import useMentionSuggestions, {
  findMentionSuggestionForEnter,
  MENTION_SUGGESTION_LIMIT,
  MENTION_SUGGESTION_MIN_QUERY_LENGTH,
  type MentionSuggestion,
  MOBILE_MENTION_SUGGESTION_LIMIT
} from "@/hooks/prosekit/useMentionSuggestions";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const AccountMentionPicker = () => {
  const editor = useEditor<EditorExtension>();
  const { currentAccount } = useAccountStore();
  const { state } = useComposerContext();
  const isMobile = useMediaQuery(MOBILE_MAX_WIDTH_QUERY);
  const [queryString, setQueryString] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [recentRevision, setRecentRevision] = useState(0);
  const popoverRef = useRef<ComponentRef<typeof AutocompletePopover>>(null);
  const threadMention = useMemo(
    () =>
      collectComposerThreadMentionContext({
        commentOn: state.commentOn,
        quotedPost: state.quotedPost,
        viewerAddress: currentAccount?.address
      }),
    [currentAccount?.address, state.commentOn, state.quotedPost]
  );
  const meetsMinQueryLength =
    queryString.trim().length >= MENTION_SUGGESTION_MIN_QUERY_LENGTH;
  const {
    isLoading,
    isSearching,
    results: allResults
  } = useMentionSuggestions({
    limit: isMobile
      ? MOBILE_MENTION_SUGGESTION_LIMIT
      : MENTION_SUGGESTION_LIMIT,
    mentionedAddresses: threadMention.mentionedAddresses,
    minQueryLength: MENTION_SUGGESTION_MIN_QUERY_LENGTH,
    query: queryString,
    recentRevision,
    threadSuggestions: threadMention.suggestions
  });

  // People already tagged in this post are left out of the opening list
  // (they used to fill its top rows as "recent"); typing their name still
  // finds them.
  const draftMentionKeys = useMemo(() => {
    const keys = new Set<string>();

    if (!isOpen || !editor.mounted) {
      return keys;
    }

    editor.state.doc.descendants((node) => {
      if (node.type.name === "mention" && node.attrs.kind === "account") {
        keys.add(String(node.attrs.id).toLowerCase());
      }
    });

    return keys;
  }, [editor, isOpen, recentRevision]);
  const results = useMemo(
    () =>
      queryString.trim() || !draftMentionKeys.size
        ? allResults
        : allResults.filter(
            (suggestion) =>
              !draftMentionKeys.has(suggestion.address.toLowerCase())
          ),
    [allResults, draftMentionKeys, queryString]
  );

  const insertMentionAccount = useCallback(
    (account: MentionSuggestion) => {
      editor.commands.insertMention({
        id: account.address,
        kind: "account",
        value: normalizeAccountMentionHandle(account.username)
      });
      editor.commands.insertText({ text: " " });
      addRecentMentionAccount(storedMentionFromSelection(account));
      setRecentRevision((revision) => revision + 1);
    },
    [editor.commands]
  );

  const handleAccountInsertWithMatchCleanup = useCallback(
    (account: MentionSuggestion) => {
      deleteComposerAutocompleteMatch(editor);
      insertMentionAccount(account);
    },
    [editor, insertMentionAccount]
  );

  const handleAutocompleteValueChange = useCallback(
    (address: string) => {
      const account = results.find(
        (suggestion) => suggestion.address === address
      );

      if (!account) {
        return;
      }

      deleteComposerAutocompleteMatch(editor);
      insertMentionAccount(account);
    },
    [editor, insertMentionAccount, results]
  );

  useEffect(() => {
    if (!editor.mounted || !isOpen || !meetsMinQueryLength) {
      return;
    }

    // Enter and Tab take the highlighted row. This listener runs before the
    // list's own keys, and it used to always insert the top-ranked account,
    // so choosing someone with the arrow keys and pressing Enter tagged the
    // wrong person. With nothing highlighted it falls back to the top row.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key !== "Enter" && event.key !== "Tab") ||
        event.shiftKey ||
        event.isComposing
      ) {
        return;
      }

      const popoverElement =
        popoverRef.current as unknown as HTMLElement | null;
      const highlightedAddress = popoverElement
        ?.querySelector<HTMLElement>(
          '[data-focused="true"][data-mention-address]'
        )
        ?.getAttribute("data-mention-address");
      const highlighted = highlightedAddress
        ? results.find(
            (suggestion) =>
              suggestion.address.toLowerCase() ===
              highlightedAddress.toLowerCase()
          )
        : undefined;
      const target =
        highlighted ?? findMentionSuggestionForEnter(results, queryString);

      if (!target) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      handleAccountInsertWithMatchCleanup(target);
    };

    editor.view.dom.addEventListener("keydown", handleKeyDown, true);

    return () => {
      editor.view.dom.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [
    editor,
    handleAccountInsertWithMatchCleanup,
    isOpen,
    meetsMinQueryLength,
    queryString,
    results
  ]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);

    if (!open) {
      setQueryString("");
    }
  }, []);

  return (
    <AutocompletePopover
      className={cn(
        "block rounded-control border border-border-default p-0",
        SURFACE_FLOAT_DROPDOWN_CLASS,
        "overflow-hidden",
        isMobile
          ? "z-overlay w-[min(calc(100vw-1.5rem),26rem)]"
          : "z-menu w-80 max-w-[min(22rem,calc(100vw-2rem))]",
        !isOpen || !meetsMinQueryLength ? "hidden" : null
      )}
      fitViewport
      offset={isMobile ? 8 : 12}
      onOpenChange={handleOpenChange}
      onQueryChange={setQueryString}
      overflowPadding={isMobile ? 12 : 16}
      placement={isMobile ? "top-start" : "bottom-start"}
      ref={popoverRef}
      regex={EditorRegex.accountMention}
    >
      <MentionSuggestionList
        isLoading={isLoading}
        isMobile={isMobile}
        isSearching={isSearching}
        onValueChange={handleAutocompleteValueChange}
        query={queryString}
        results={results}
      />
    </AutocompletePopover>
  );
};

export default AccountMentionPicker;
