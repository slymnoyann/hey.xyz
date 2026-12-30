import { LENS_NAMESPACE } from "@/data/constants";

interface ShareIntentParams {
  text: string | null;
  url: string | null;
  via: string | null;
}

const normalizeShareIntentVia = (via: string): string => {
  return via
    .trim()
    .replace(/^@/, "")
    .replace(new RegExp(`^${LENS_NAMESPACE}`, "i"), "")
    .toLowerCase();
};

export const buildShareIntentPostContent = ({
  text,
  url,
  via: _via
}: ShareIntentParams): string | null => {
  if (!text) {
    return null;
  }

  return `${text}${url ? `\n\n${url}` : ""}`;
};

export const getShareIntentVia = (
  searchParams: URLSearchParams
): string | null => {
  const via = searchParams.get("via");

  if (!via) {
    return null;
  }

  return normalizeShareIntentVia(via);
};

export const SHARE_INTENT_QUERY_KEYS = ["text", "url", "via"] as const;
