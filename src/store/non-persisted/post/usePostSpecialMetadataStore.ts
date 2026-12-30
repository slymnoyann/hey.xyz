import type { MetadataTransactionType } from "@lens-protocol/metadata";
import { createTrackedStore } from "@/store/createTrackedStore";

export type PostSpecialMetadataKind =
  | "article"
  | "embed"
  | "mint"
  | "transaction";

interface TransactionDraft {
  chainId: number;
  txHash: string;
  type: MetadataTransactionType;
}

interface State {
  articleTitle: string;
  clearSpecialMetadata: () => void;
  embedUrl: string;
  kind: PostSpecialMetadataKind | null;
  mintLink: string;
  setArticle: (title?: string) => void;
  setEmbed: (url: string) => void;
  setMint: (url: string) => void;
  setTransaction: (draft: TransactionDraft) => void;
  transaction: TransactionDraft | null;
}

const emptyState = {
  articleTitle: "",
  embedUrl: "",
  kind: null as PostSpecialMetadataKind | null,
  mintLink: "",
  transaction: null as TransactionDraft | null
};

const { useStore: usePostSpecialMetadataStore } = createTrackedStore<State>(
  (set) => ({
    ...emptyState,
    clearSpecialMetadata: () => set(() => ({ ...emptyState })),
    setArticle: (title = "") =>
      set(() => ({
        ...emptyState,
        articleTitle: title.trim(),
        kind: "article"
      })),
    setEmbed: (url) =>
      set(() => ({
        ...emptyState,
        embedUrl: url.trim(),
        kind: "embed"
      })),
    setMint: (url) =>
      set(() => ({
        ...emptyState,
        kind: "mint",
        mintLink: url.trim()
      })),
    setTransaction: (draft) =>
      set(() => ({
        ...emptyState,
        kind: "transaction",
        transaction: {
          chainId: draft.chainId,
          txHash: draft.txHash.trim(),
          type: draft.type
        }
      }))
  })
);

export { usePostSpecialMetadataStore };
