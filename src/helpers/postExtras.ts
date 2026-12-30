import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import {
  requestStoredTranslationRows,
  type StoredTranslationRequest
} from "@/helpers/translate/storedTranslationLookup";
import {
  requeuePostViewIds,
  settlePostViewIds,
  takeQueuedPostViewIds
} from "@/hooks/usePostViewCount";

let isMissing = false;

export const resetPostExtrasForTests = (): void => {
  isMissing = false;
};

/**
 * Stored translations, with the view counts that are waiting to be read in the
 * same answer (`get_post_extras`). A feed page needs both for the same posts
 * and used to ask twice.
 */
export const requestTranslationsWithViews: StoredTranslationRequest = async (
  hashes,
  locale,
  signal
) => {
  const config = getSupabaseConfig();
  const postIds = config && !isMissing ? takeQueuedPostViewIds() : [];

  if (!config || postIds.length === 0) {
    return requestStoredTranslationRows(hashes, locale, signal);
  }

  let isSettled = false;

  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/get_post_extras`, {
      body: JSON.stringify({
        p_hashes: hashes,
        p_locale: locale,
        p_post_ids: postIds
      }),
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${config.anonKey}`,
        apikey: config.anonKey,
        "Content-Type": "application/json"
      },
      method: "POST",
      signal
    });

    if (response.status === 404) {
      isMissing = true;
      return await requestStoredTranslationRows(hashes, locale, signal);
    }

    if (!response.ok) {
      throw new Error(`Post extras failed (${response.status})`);
    }

    const payload = (await response.json()) as {
      translations?: unknown;
      views?: unknown;
    };

    if (Array.isArray(payload.views)) {
      settlePostViewIds(postIds, payload.views);
      isSettled = true;
    }

    return payload.translations;
  } finally {
    if (!isSettled) {
      requeuePostViewIds(postIds);
    }
  }
};
