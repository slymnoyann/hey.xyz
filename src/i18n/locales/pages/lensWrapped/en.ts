export interface LensWrappedPageContent {
  actions: {
    copyFailed: string;
    copyImage: string;
    imageCopied: string;
    imageFailed: string;
    shareOnHey: string;
    shareOnX: string;
  };
  error: string;
  intro: string;
  loadingTitle: string;
  lookup: {
    button: string;
    label: string;
    placeholder: string;
    signedOut: string;
  };
  notFound: string;
  pageTitle: string;
  partialNote: string;
  retry: string;
  scanning: string;
  title: string;
}

export const lensWrappedPage: LensWrappedPageContent = {
  actions: {
    copyFailed: "Couldn't copy the image. Try again.",
    copyImage: "Copy image",
    imageCopied: "Image copied",
    imageFailed: "Couldn't make the image. Try again.",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X"
  },
  error: "Couldn't read this account's posts.",
  intro:
    "Your Lens year in one card: what you posted in {year}, next to everything since you joined.",
  loadingTitle: "Wrapping your year on Lens…",
  lookup: {
    button: "See wrapped",
    label: "Lens username",
    placeholder: "username",
    signedOut:
      "Enter a Lens username to see its wrapped, or log in to see yours."
  },
  notFound: "No Lens account has that username.",
  pageTitle: "Lens Wrapped • Hey",
  partialNote:
    "All-time patterns use the newest {count} items; all-time likes are approximate.",
  retry: "Try again",
  scanning: "{count} posts read",
  title: "Lens Wrapped"
};
