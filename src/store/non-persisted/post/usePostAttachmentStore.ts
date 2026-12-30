import { createTrackedStore } from "@/store/createTrackedStore";
import type { NewAttachment } from "@/types/misc";

interface State {
  addAttachments: (attachments: NewAttachment[]) => void;
  attachments: NewAttachment[];
  isUploading: boolean;
  mediaError: string;
  mediaErrorNonce: number;
  removeAttachments: (ids: string[]) => void;
  setAttachments: (attachments: NewAttachment[]) => void;
  setIsUploading: (isUploading: boolean) => void;
  setMediaError: (mediaError: string) => void;
  updateAttachments: (attachments: NewAttachment[]) => void;
}

const keptPreviewUris = new Set<string>();

const revokePreviewUri = (attachment: NewAttachment) => {
  if (!attachment.previewUri.startsWith("blob:")) {
    return;
  }

  if (keptPreviewUris.has(attachment.previewUri)) {
    return;
  }

  URL.revokeObjectURL(attachment.previewUri);
};

/** Keep blob previews alive while a failed publish can still be restored. */
export const keepAttachmentPreviews = (uris: readonly string[]): void => {
  for (const uri of uris) {
    if (uri.startsWith("blob:")) {
      keptPreviewUris.add(uri);
    }
  }
};

export const releaseKeptAttachmentPreviews = (
  uris: readonly string[]
): void => {
  const live = new Set(
    postAttachmentStore
      .getState()
      .attachments.map((attachment) => attachment.previewUri)
  );

  for (const uri of uris) {
    keptPreviewUris.delete(uri);

    if (uri.startsWith("blob:") && !live.has(uri)) {
      URL.revokeObjectURL(uri);
    }
  }
};

const { store: postAttachmentStore, useStore: usePostAttachmentStore } =
  createTrackedStore<State>((set) => ({
    addAttachments: (newAttachments) =>
      set((state) => {
        return {
          attachments: [...state.attachments, ...newAttachments],
          mediaError: ""
        };
      }),
    attachments: [],
    isUploading: false,
    mediaError: "",
    mediaErrorNonce: 0,
    removeAttachments: (ids) =>
      set((state) => {
        const attachments = [...state.attachments];
        for (const id of ids) {
          const index = attachments.findIndex((a) => a.id === id);
          if (index !== -1) {
            revokePreviewUri(attachments[index]);
            attachments.splice(index, 1);
          }
        }
        return { attachments, mediaError: "" };
      }),
    setAttachments: (attachments) =>
      set((state) => {
        for (const attachment of state.attachments) {
          const isKept = attachments.some(
            ({ id, previewUri }) =>
              id === attachment.id && previewUri === attachment.previewUri
          );
          if (!isKept) {
            revokePreviewUri(attachment);
          }
        }
        return { attachments, mediaError: "" };
      }),
    setIsUploading: (isUploading) => set(() => ({ isUploading })),
    setMediaError: (mediaError) =>
      set((state) => ({
        mediaError,
        mediaErrorNonce: mediaError
          ? state.mediaErrorNonce + 1
          : state.mediaErrorNonce
      })),
    updateAttachments: (updateAttachments) =>
      set((state) => {
        const attachments = [...state.attachments];
        for (const attachment of updateAttachments) {
          const index = attachments.findIndex((a) => a.id === attachment.id);
          if (index !== -1) {
            if (attachments[index].previewUri !== attachment.previewUri) {
              revokePreviewUri(attachments[index]);
            }
            attachments[index] = attachment;
          }
        }
        return { attachments };
      })
  }));

export { postAttachmentStore, usePostAttachmentStore };
