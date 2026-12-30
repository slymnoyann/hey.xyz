import { addTypenameToDocument } from "@apollo/client/utilities";
import { print } from "graphql";
import { LENS_API_URL } from "@/data/constants";
import { compactGraphql } from "@/helpers/compactGraphql";
import {
  type EarlyPostOperation,
  putEarlyPostResponse
} from "@/helpers/earlyPostResponses";
import { readEarlySession } from "@/helpers/earlySession";
import lensFetch from "@/helpers/lensFetch";
import { readServerResponses } from "@/helpers/serverResponses";
import {
  PostDocument,
  PostReferencesDocument,
  type PostReferencesRequest
} from "@/indexer/generated";

const TIMEOUT_MS = 8000;
const POST_PATH_PATTERN = /^\/posts\/([^/]+)\/?$/;

/**
 * Same request as `buildPostCommentsRequest` (a test compares them). Spelled
 * out because that helper is part of the entry chunk, and importing it would
 * make this chunk wait for the whole app.
 */
export const buildEarlyCommentsRequest = (
  postId: string
): PostReferencesRequest =>
  ({
    pageSize: "TEN",
    referencedPost: postId,
    referenceTypes: ["COMMENT_ON"],
    relevancyFilter: "RELEVANT",
    visibilityFilter: "VISIBLE"
  }) as PostReferencesRequest;

const readBootstrapPostId = (slug: string): string | null => {
  try {
    const raw = document.getElementById("__HEY_POST_BOOTSTRAP__")?.textContent;
    const parsed = raw
      ? (JSON.parse(raw) as { id?: unknown; slug?: unknown })
      : null;

    return typeof parsed?.id === "string" && parsed.slug === slug
      ? parsed.id
      : null;
  } catch {
    return null;
  }
};

const readPostId = (payload: unknown): string | null => {
  const post = (
    payload as {
      data?: { post?: { id?: string; repostOf?: { id?: string } } | null };
    } | null
  )?.data?.post;

  return post?.repostOf?.id ?? post?.id ?? null;
};

/**
 * Asks for the post and its first comments page while the app bundle is still
 * downloading. Both answers are handed to the first matching Apollo operation
 * by `earlyPostLink`, so a failure here only means the page asks again itself.
 */
export const startEarlyPostData = async (): Promise<void> => {
  const slug = POST_PATH_PATTERN.exec(window.location.pathname)?.[1];
  const session = slug ? await readEarlySession() : null;

  if (!slug || !session) {
    return;
  }

  // The document already carries both answers.
  if (!session.accessToken && readServerResponses().length > 0) {
    return;
  }

  const signal = AbortSignal.timeout(TIMEOUT_MS);

  const send = (
    operationName: EarlyPostOperation,
    document: typeof PostDocument,
    request: object
  ): Promise<unknown> => {
    const response = lensFetch(LENS_API_URL, {
      body: JSON.stringify({
        operationName,
        query: compactGraphql(print(addTypenameToDocument(document))),
        variables: { request }
      }),
      headers: {
        "content-type": "application/json",
        ...(session.accessToken
          ? { "X-Access-Token": session.accessToken }
          : {})
      },
      method: "POST",
      signal
    })
      .then((result) => (result.ok ? result.json() : null))
      .catch(() => null);

    putEarlyPostResponse(operationName, request, session, response);
    return response;
  };

  const sendComments = (postId: string): void => {
    void send(
      "PostReferences",
      PostReferencesDocument,
      buildEarlyCommentsRequest(postId)
    );
  };

  const bootstrapPostId = readBootstrapPostId(slug);

  if (bootstrapPostId) {
    sendComments(bootstrapPostId);
  }

  void send("Post", PostDocument, { post: slug }).then((payload) => {
    const postId = readPostId(payload);

    // No server-rendered id (or a stale one): chain off the post itself.
    if (postId && postId !== bootstrapPostId) {
      sendComments(postId);
    }
  });
};
