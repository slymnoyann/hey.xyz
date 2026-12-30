import { beforeEach, describe, expect, it, vi } from "vitest";
import { getComposerDraftKey } from "@/helpers/composerDraftStorage";
import {
  dropPublishRecovery,
  hasPublishRecovery,
  holdPublishRecovery,
  openPublishRecovery
} from "@/helpers/publish/publishRecovery";
import { newPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import {
  keepAttachmentPreviews,
  postAttachmentStore
} from "@/store/non-persisted/post/usePostAttachmentStore";
import { postStore } from "@/store/non-persisted/post/usePostStore";

const draftKey = "hey:composer-draft:compose:root";

const snapshot = (content: string, key = draftKey) => ({
  attachments: [] as [],
  commentOn: null,
  content,
  draftKey: key,
  pollAction: null,
  quotedPost: null
});

describe("publishRecovery", () => {
  beforeEach(() => {
    postStore.getState().setPostContent("", draftKey);
    postStore.getState().setQuotedPost(undefined);
    postAttachmentStore.getState().setAttachments([]);
    newPostModalStore.getState().setShow(false);
  });

  it("restores text, media, and opens the composer", () => {
    const id = holdPublishRecovery({
      ...snapshot("hello again"),
      attachments: [
        {
          id: "media-1",
          mimeType: "image/png",
          previewUri: "https://example.com/cat.png",
          type: "Image"
        }
      ]
    });

    expect(id).toBeTruthy();
    expect(openPublishRecovery(id as string)).toBe("opened");
    expect(postStore.getState().contentByComposerKey[draftKey]).toBe(
      "hello again"
    );
    expect(postAttachmentStore.getState().attachments).toHaveLength(1);
    expect(newPostModalStore.getState().show).toBe(true);
    expect(hasPublishRecovery(id)).toBe(false);
  });

  it("reopens under the same draft key with the chosen destination", () => {
    const id = holdPublishRecovery({
      ...snapshot("to my profile"),
      destination: "__profile__"
    });

    expect(openPublishRecovery(id as string)).toBe("opened");

    const { modalDestination, modalFeed } = newPostModalStore.getState();
    expect(getComposerDraftKey({ feed: modalFeed })).toBe(draftKey);
    expect(modalDestination).toBe("__profile__");
  });

  it("keeps two publishes separate", () => {
    const first = holdPublishRecovery(snapshot("one", "key-one"));
    const second = holdPublishRecovery(snapshot("two", "key-two"));

    expect(openPublishRecovery(first as string)).toBe("opened");
    expect(postStore.getState().contentByComposerKey["key-one"]).toBe("one");
    expect(hasPublishRecovery(second)).toBe(true);
    expect(postStore.getState().contentByComposerKey["key-two"]).not.toBe(
      "one"
    );
  });

  it("does not overwrite an open composer", () => {
    const id = holdPublishRecovery(snapshot("saved"));
    newPostModalStore.getState().openComposeModal();
    postStore.getState().setPostContent("writing now", draftKey);

    expect(openPublishRecovery(id as string)).toBe("busy");
    expect(postStore.getState().contentByComposerKey[draftKey]).toBe(
      "writing now"
    );
    expect(hasPublishRecovery(id)).toBe(true);
  });

  it("revokes blob urls when the recovery is dropped", () => {
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const uri = "blob:http://localhost/draft";
    keepAttachmentPreviews([uri]);
    const id = holdPublishRecovery({
      ...snapshot("with media"),
      attachments: [
        {
          id: "file",
          mimeType: "image/png",
          previewUri: uri,
          type: "Image"
        }
      ]
    });

    dropPublishRecovery(id as string);

    expect(revoke).toHaveBeenCalledWith(uri);
    revoke.mockRestore();
  });
});
