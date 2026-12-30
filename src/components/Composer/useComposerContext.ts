import {
  createContext,
  type Dispatch,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  type SetStateAction,
  use
} from "react";
import type { ParsedOnchainGmCommand } from "@/helpers/onchainGm/parseOnchainGmCommand";
import type { PostFragment } from "@/indexer/generated";
import type { ComposerQuotedPost } from "@/store/non-persisted/post/usePostStore";
import type { IGif } from "@/types/giphy";
import type { NewAttachment } from "@/types/misc";

export type ComposerLayout = "inline" | "modal";

export interface ComposerContextValue {
  state: {
    articleTitle: string | null;
    attachments: NewAttachment[];
    characterCount: number;
    /**
     * The post a Hey link inside a comment points at. A publication is either
     * a comment or a quote, so the composer offers the switch instead of
     * publishing both relations at once.
     */
    commentQuoteCandidate: PostFragment | null;
    isComment: boolean;
    isComposerExpanded: boolean;
    isPostDisabled: boolean;
    needsFeedDestination: boolean;
    isSubmitting: boolean;
    embedUrl: string | null;
    linkPreviewUrl: string | null;
    mintLink: string | null;
    nativeBalance: number;
    onchainGmCommand: ParsedOnchainGmCommand | null;
    postContent: string;
    postContentError: string;
    publishFeeRequiredWei: bigint | null;
    quotedPost: ComposerQuotedPost | undefined;
    commentOn: PostFragment | undefined;
    editingPost: PostFragment | undefined;
    showEmojiPicker: boolean;
    showPublishFeeBalanceAlert: boolean;
    specialTransaction: {
      chainId: number;
      txHash: string;
      type: string;
    } | null;
    supportsCollapsedComposer: boolean;
    useOutlinePostButton: boolean;
  };
  actions: {
    handleCollapsedComposerClick: () => void;
    handleCollapsedComposerKeyDown: (
      event: KeyboardEvent<HTMLDivElement>
    ) => void;
    handleCollapsedComposerMouseDown: (
      event: MouseEvent<HTMLButtonElement>
    ) => void;
    handleComposerBlur: (event: FocusEvent<HTMLDivElement>) => void;
    handleComposerFocus: () => void;
    handleConvertCommentToQuote: () => void;
    handleCreatePost: () => Promise<unknown>;
    handleDismissEmojiPicker: () => void;
    handleRemoveQuotedPost: () => void;
    handleToolbarPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
    setGifAttachment: (gif: IGif) => void;
    setSelectedFeed: (feed: string, groupAddress?: string) => void;
    setShowEmojiPicker: Dispatch<SetStateAction<boolean>>;
  };
  meta: {
    className?: string;
    composerSurfaceRef: RefObject<HTMLDivElement | null>;
    draftKey: string;
    feed?: string;
    layout: ComposerLayout;
    selectedFeed: string;
    shouldAutoFocusComposer: boolean;
  };
}

const ComposerContext = createContext<ComposerContextValue | null>(null);

export const ComposerContextProvider = ComposerContext.Provider;

export const useComposerContext = (): ComposerContextValue => {
  const value = use(ComposerContext);

  if (!value) {
    throw new Error("useComposerContext must be used within ComposerProvider");
  }

  return value;
};
