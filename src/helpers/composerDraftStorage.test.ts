import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearComposerDraftIfUnchanged,
  getComposerDraftKey,
  getSavedDraftKey,
  persistComposerDraftFromStore,
  readComposerDraft,
  setActiveSavedDraftKey,
  writeComposerDraft
} from "@/helpers/composerDraftStorage";
import { accountStore } from "@/store/persisted/useAccountStore";

const storage = new Map<string, string>();

vi.stubGlobal("localStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  key: (index: number) => [...storage.keys()][index] ?? null,
  get length() {
    return storage.size;
  },
  removeItem: (key: string) => storage.delete(key),
  setItem: (key: string, value: string) => storage.set(key, value)
});

const signInAs = (address: string) =>
  accountStore.getState().setCurrentAccount({ address } as never);

const root = getComposerDraftKey({});

describe("composerDraftStorage", () => {
  beforeEach(() => {
    storage.clear();
    setActiveSavedDraftKey(null);
    signInAs("0xA");
  });

  it("keeps each account's draft to itself", () => {
    writeComposerDraft(root, "mine");
    signInAs("0xB");
    expect(readComposerDraft(root)).toBe("");
    signInAs("0xA");
    expect(readComposerDraft(root)).toBe("mine");
  });

  it("keeps a quote apart from a plain post", () => {
    writeComposerDraft(root, "post");
    writeComposerDraft(getSavedDraftKey(root, "q1"), "quote");
    expect(readComposerDraft(root)).toBe("post");
  });

  it("does not erase newer writing when an older publish settles", () => {
    writeComposerDraft(root, "newer");
    clearComposerDraftIfUnchanged(root, "older");
    expect(readComposerDraft(root)).toBe("newer");
    clearComposerDraftIfUnchanged(root, "newer");
    expect(readComposerDraft(root)).toBe("");
  });

  it("does not erase a draft the composer has not loaded yet", () => {
    writeComposerDraft(root, "saved");
    persistComposerDraftFromStore(root);
    expect(readComposerDraft(root)).toBe("saved");
    setActiveSavedDraftKey(root);
    persistComposerDraftFromStore(root);
    expect(readComposerDraft(root)).toBe("");
  });

  it("drops the oldest drafts past the limit", () => {
    for (let index = 0; index < 35; index++) {
      vi.spyOn(Date, "now").mockReturnValue(index + 1);
      writeComposerDraft(getComposerDraftKey({ postId: `${index}` }), "text");
    }
    vi.restoreAllMocks();
    expect(readComposerDraft(getComposerDraftKey({ postId: "0" }))).toBe("");
    expect(readComposerDraft(getComposerDraftKey({ postId: "34" }))).toBe(
      "text"
    );
  });

  it("reports when the browser refuses to store", () => {
    const spy = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(writeComposerDraft(root, "text")).toBe(false);
    spy.mockRestore();
  });
});
