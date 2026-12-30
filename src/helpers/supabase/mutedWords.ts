import type {
  MutedWord,
  MutedWordActorTarget,
  MutedWordTarget
} from "@/helpers/mutedWords/types";
import {
  getMutedWordsFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";
import { getFreshLensAccessToken } from "@/helpers/tokenManager";

export const MUTED_WORDS_QUERY_KEY = "mutedWords";

interface MutedWordsResponse {
  code?: string;
  message?: string;
  words?: MutedWord[];
}

export interface AddMutedWordInput {
  actorTarget: MutedWordActorTarget;
  expiresAt: string | null;
  targets: MutedWordTarget[];
  value: string;
}

class MutedWordsRequestError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
    this.name = "MutedWordsRequestError";
  }
}

const requestMutedWords = async (
  body: Record<string, unknown>
): Promise<MutedWord[]> => {
  const config = getSupabaseConfig();
  const functionUrl = getMutedWordsFunctionUrl();
  // Refreshed first when it is expiring: a stale token is a guaranteed 401.
  const accessToken = await getFreshLensAccessToken();

  if (!config || !functionUrl) {
    throw new MutedWordsRequestError("Muted words service is not configured");
  }

  if (!accessToken) {
    throw new MutedWordsRequestError("Missing Lens access token");
  }

  const response = await fetch(functionUrl, {
    body: JSON.stringify(body),
    headers: {
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json",
      "X-Lens-Access-Token": accessToken
    },
    method: "POST"
  });

  const payload = (await response
    .json()
    .catch(() => ({}))) as MutedWordsResponse;

  if (!response.ok) {
    throw new MutedWordsRequestError(
      payload.message ??
        (body.action === "list"
          ? "Failed to load muted words"
          : "Failed to update muted words"),
      payload.code
    );
  }

  return payload.words ?? [];
};

export const fetchMutedWords = (): Promise<MutedWord[]> =>
  requestMutedWords({ action: "list" });

export const addMutedWord = (input: AddMutedWordInput): Promise<MutedWord[]> =>
  requestMutedWords({
    action: "add",
    actorTarget: input.actorTarget,
    expiresAt: input.expiresAt,
    targets: input.targets,
    value: input.value
  });

export const updateMutedWordExpiry = (
  id: string,
  expiresAt: string | null
): Promise<MutedWord[]> =>
  requestMutedWords({
    action: "update",
    expiresAt,
    id
  });

export const removeMutedWord = (id: string): Promise<MutedWord[]> =>
  requestMutedWords({
    action: "remove",
    id
  });
